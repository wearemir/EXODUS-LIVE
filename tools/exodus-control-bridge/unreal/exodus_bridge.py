# EXODUS CONTROL BRIDGE — Unreal Editor Python
# Run this script from Unreal's Python console or execute it as an Editor Utility Python script.
# Requires the built-in Python Editor Script Plugin.
import unreal
import os, json, time, threading

ROOT = os.path.join(os.path.expanduser("~"), "Documents", "EXODUS-Control-Bridge")
QUEUE = os.path.join(ROOT, "commands.jsonl")
STATUS = os.path.join(ROOT, "status.json")
os.makedirs(ROOT, exist_ok=True)
_running = True
_seen = set()

def _write_status(message="Ready"):
    data = {"running": True, "message": message, "level": unreal.EditorLevelLibrary.get_editor_world().get_name() if unreal.EditorLevelLibrary.get_editor_world() else None, "updated_at": time.time()}
    with open(STATUS, "w", encoding="utf-8") as f: json.dump(data, f)

def _find_actor(label):
    for actor in unreal.EditorLevelLibrary.get_all_level_actors():
        if actor.get_actor_label() == label: return actor
    return None

def _spawn_light(args, spot=False):
    cls = unreal.SpotLight if spot else unreal.PointLight
    actor = unreal.EditorLevelLibrary.spawn_actor_from_class(cls, unreal.Vector(float(args["x"]),float(args["y"]),float(args["z"])), unreal.Rotator(0,0,0))
    actor.set_actor_label(str(args["name"]))
    component = actor.get_component_by_class(unreal.SpotLightComponent if spot else unreal.PointLightComponent)
    if component:
        component.set_editor_property("intensity", float(args.get("intensity", 5000)))
        if spot:
            component.set_editor_property("inner_cone_angle", float(args.get("inner_cone", 20)))
            component.set_editor_property("outer_cone_angle", float(args.get("outer_cone", 35)))
    return actor.get_actor_label()

def _execute(cmd):
    action, args = cmd["command"], cmd.get("args", {})
    if action == "create_point_light": return _spawn_light(args, False)
    if action == "create_spot_light": return _spawn_light(args, True)
    if action == "create_cube":
        actor = unreal.EditorLevelLibrary.spawn_actor_from_class(unreal.StaticMeshActor, unreal.Vector(float(args["x"]),float(args["y"]),float(args["z"])), unreal.Rotator(0,0,0))
        actor.set_actor_label(str(args["name"]))
        mesh = unreal.EditorAssetLibrary.load_asset("/Engine/BasicShapes/Cube")
        actor.static_mesh_component.set_static_mesh(mesh)
        s=float(args.get("scale",1)); actor.set_actor_scale3d(unreal.Vector(s,s,s))
        return actor.get_actor_label()
    if action == "set_actor_transform":
        actor=_find_actor(str(args["name"]))
        if not actor: raise RuntimeError("Actor not found: "+str(args["name"]))
        actor.set_actor_location(unreal.Vector(float(args["x"]),float(args["y"]),float(args["z"])),False,True)
        if "yaw" in args: actor.set_actor_rotation(unreal.Rotator(0,float(args["yaw"]),0),False)
        if "scale" in args:
            s=float(args["scale"]); actor.set_actor_scale3d(unreal.Vector(s,s,s))
        return actor.get_actor_label()
    if action == "save_level":
        unreal.EditorLevelLibrary.save_current_level()
        return "Level saved"
    raise RuntimeError("Unsupported command: "+str(action))

def _poll():
    global _running
    while _running:
        try:
            if os.path.exists(QUEUE):
                with open(QUEUE,"r",encoding="utf-8") as f: lines=f.readlines()
                pending=[]
                for line in lines:
                    try:
                        cmd=json.loads(line)
                        if cmd.get("id") in _seen: continue
                        _seen.add(cmd.get("id"))
                        # Editor APIs must execute on the editor thread; enqueue via Slate ticker.
                        def run(c=cmd):
                            try:
                                result=_execute(c)
                                _write_status("Completed "+c["command"]+": "+str(result))
                                unreal.log("[EXODUS BRIDGE] "+str(result))
                            except Exception as exc:
                                _write_status("Command failed: "+str(exc))
                                unreal.log_error("[EXODUS BRIDGE] "+str(exc))
                            return False
                        unreal.register_slate_post_tick_callback(lambda delta, fn=run: fn())
                    except Exception as exc: unreal.log_error("[EXODUS BRIDGE] Invalid queue item: "+str(exc))
                # Keep queue bounded; IDs are de-duplicated in this session.
                if len(lines)>100: open(QUEUE,"w",encoding="utf-8").close()
        except Exception as exc: unreal.log_error("[EXODUS BRIDGE] "+str(exc))
        _write_status("Connected — polling commands")
        time.sleep(0.5)

thread = threading.Thread(target=_poll, daemon=True)
thread.start()
_write_status("Connected — waiting for commands")
unreal.log("[EXODUS BRIDGE] Started. MCP server can now queue approved editor actions.")
