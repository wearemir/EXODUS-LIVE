# EXODUS CONTROL BRIDGE — Unreal Editor Python
# Run in Unreal's Python console. Requires the Python Editor Script Plugin.
import unreal
import os, json, time

ROOT = os.path.join(os.path.expanduser("~"), "Documents", "EXODUS-Control-Bridge")
COMMANDS = os.path.join(ROOT, "commands")
RESULTS = os.path.join(ROOT, "results")
STATUS = os.path.join(ROOT, "status.json")
os.makedirs(COMMANDS, exist_ok=True)
os.makedirs(RESULTS, exist_ok=True)
_poll_elapsed = 0.0
_callback_handle = None

def _atomic_json(path, data):
    temp = path + ".tmp"
    with open(temp, "w", encoding="utf-8") as handle:
        json.dump(data, handle)
    os.replace(temp, path)

def _write_status(message="Connected"):
    try:
        world = unreal.EditorLevelLibrary.get_editor_world()
        level = world.get_name() if world else None
    except Exception:
        level = None
    _atomic_json(STATUS, {"running": True, "message": message, "level": level, "updated_at": time.time()})

def _find_actor(label):
    for actor in unreal.EditorLevelLibrary.get_all_level_actors():
        if actor.get_actor_label() == label:
            return actor
    return None

def _spawn_light(args, spot=False):
    cls = unreal.SpotLight if spot else unreal.PointLight
    actor = unreal.EditorLevelLibrary.spawn_actor_from_class(cls, unreal.Vector(float(args["x"]), float(args["y"]), float(args["z"])), unreal.Rotator(0, 0, 0))
    if not actor:
        raise RuntimeError("Unreal could not create the light actor")
    actor.set_actor_label(str(args["name"]))
    component_cls = unreal.SpotLightComponent if spot else unreal.PointLightComponent
    component = actor.get_component_by_class(component_cls)
    if component:
        component.set_editor_property("intensity", float(args.get("intensity", 5000)))
        if spot:
            component.set_editor_property("inner_cone_angle", float(args.get("inner_cone", 20)))
            component.set_editor_property("outer_cone_angle", float(args.get("outer_cone", 35)))
    return actor.get_actor_label()

def _execute(cmd):
    action, args = cmd["command"], cmd.get("args", {})
    if action == "create_point_light":
        return _spawn_light(args, False)
    if action == "create_spot_light":
        return _spawn_light(args, True)
    if action == "create_cube":
        actor = unreal.EditorLevelLibrary.spawn_actor_from_class(unreal.StaticMeshActor, unreal.Vector(float(args["x"]), float(args["y"]), float(args["z"])), unreal.Rotator(0, 0, 0))
        if not actor:
            raise RuntimeError("Unreal could not create the cube actor")
        actor.set_actor_label(str(args["name"]))
        mesh = unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Cube")
        if not mesh:
            raise RuntimeError("Unreal basic cube mesh could not be loaded")
        actor.static_mesh_component.set_static_mesh(mesh)
        scale = float(args.get("scale", 1))
        actor.set_actor_scale3d(unreal.Vector(scale, scale, scale))
        return actor.get_actor_label()
    if action == "set_actor_transform":
        actor = _find_actor(str(args["name"]))
        if not actor:
            raise RuntimeError("Actor not found: " + str(args["name"]))
        actor.set_actor_location(unreal.Vector(float(args["x"]), float(args["y"]), float(args["z"])), False, True)
        if "yaw" in args:
            actor.set_actor_rotation(unreal.Rotator(0, float(args["yaw"]), 0), False)
        if "scale" in args:
            scale = float(args["scale"])
            actor.set_actor_scale3d(unreal.Vector(scale, scale, scale))
        return actor.get_actor_label()
    if action == "save_level":
        if not unreal.EditorLevelLibrary.save_current_level():
            raise RuntimeError("Unreal did not confirm that the level was saved")
        return "Level saved"
    raise RuntimeError("Unsupported command: " + str(action))

def _poll(delta_time):
    global _poll_elapsed
    _poll_elapsed += float(delta_time)
    if _poll_elapsed < 0.5:
        return True
    _poll_elapsed = 0.0
    try:
        names = sorted(name for name in os.listdir(COMMANDS) if name.endswith(".json"))
        for name in names:
            command_path = os.path.join(COMMANDS, name)
            try:
                with open(command_path, "r", encoding="utf-8") as handle:
                    cmd = json.load(handle)
                command_id = str(cmd["id"])
                try:
                    message = str(_execute(cmd))
                    result = {"id": command_id, "ok": True, "message": message, "completed_at": time.time()}
                    unreal.log("[EXODUS BRIDGE] " + message)
                except Exception as exc:
                    result = {"id": command_id, "ok": False, "error": str(exc), "completed_at": time.time()}
                    unreal.log_error("[EXODUS BRIDGE] " + str(exc))
                _atomic_json(os.path.join(RESULTS, command_id + ".json"), result)
            except Exception as exc:
                unreal.log_error("[EXODUS BRIDGE] Could not process " + name + ": " + str(exc))
            finally:
                try:
                    os.remove(command_path)
                except OSError:
                    pass
    except Exception as exc:
        unreal.log_error("[EXODUS BRIDGE] Poll failed: " + str(exc))
    _write_status("Connected — polling commands")
    return True

_write_status("Connected — waiting for commands")
_callback_handle = unreal.register_slate_post_tick_callback(_poll)
unreal.log("[EXODUS BRIDGE] Started. Commands will be checked twice per second.")
