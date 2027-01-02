import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

const root = path.join(os.homedir(), "Documents", "EXODUS-Control-Bridge");
const commandsDir = path.join(root, "commands");
const resultsDir = path.join(root, "results");
const statusFile = path.join(root, "status.json");
const allowed = new Set(["create_point_light", "create_spot_light", "create_cube", "set_actor_transform", "save_level"]);
await Promise.all([fs.mkdir(commandsDir, { recursive: true }), fs.mkdir(resultsDir, { recursive: true })]);

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function readJson(file) { return JSON.parse(await fs.readFile(file, "utf8")); }
async function getStatus() {
  try {
    const status = await readJson(statusFile);
    const age = Date.now() / 1000 - Number(status.updated_at || 0);
    return { ...status, connected: status.running === true && age < 3, heartbeat_age_seconds: Math.max(0, Math.round(age * 10) / 10) };
  } catch { return { running: false, connected: false, message: "Unreal bridge has not started. Open Unreal and run exodus_bridge.py." }; }
}
async function dispatch(command, args) {
  const id = randomUUID();
  const file = path.join(commandsDir, id + ".json");
  const temp = file + ".tmp";
  await fs.writeFile(temp, JSON.stringify({ id, command, args, created_at: new Date().toISOString() }), "utf8");
  await fs.rename(temp, file);
  const deadline = Date.now() + 12000;
  while (Date.now() < deadline) {
    try {
      const result = await readJson(path.join(resultsDir, id + ".json"));
      await fs.rm(path.join(resultsDir, id + ".json"), { force: true });
      if (!result.ok) throw new Error(result.error || "Unreal command failed");
      return result.message || "Command completed in Unreal Editor.";
    } catch (error) {
      if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
    }
    await sleep(250);
  }
  return "Command queued, but no acknowledgement arrived within 12 seconds. Confirm Unreal Editor is open and the EXODUS Python bridge is running; check unreal_status before retrying.";
}

const server = new Server({ name: "exodus-control-bridge", version: "0.2.0" }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [
  { name: "unreal_status", description: "Check whether the EXODUS bridge is actively connected to Unreal Editor and read the current level.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
  { name: "unreal_create_point_light", description: "Create a point light in the active Unreal level.", inputSchema: { type: "object", properties: { name: {type:"string"}, x:{type:"number"}, y:{type:"number"}, z:{type:"number"}, intensity:{type:"number"}, color:{type:"array",items:{type:"number"},minItems:3,maxItems:3} }, required:["name","x","y","z"], additionalProperties:false } },
  { name: "unreal_create_spot_light", description: "Create a spot light in the active Unreal level.", inputSchema: { type: "object", properties: { name:{type:"string"}, x:{type:"number"}, y:{type:"number"}, z:{type:"number"}, intensity:{type:"number"}, inner_cone:{type:"number"}, outer_cone:{type:"number"} }, required:["name","x","y","z"], additionalProperties:false } },
  { name: "unreal_create_cube", description: "Create a basic cube mesh actor in the active Unreal level.", inputSchema: { type:"object", properties:{name:{type:"string"},x:{type:"number"},y:{type:"number"},z:{type:"number"},scale:{type:"number"}}, required:["name","x","y","z"], additionalProperties:false } },
  { name: "unreal_set_actor_transform", description: "Set location, rotation and uniform scale of an actor by its exact label.", inputSchema: {type:"object",properties:{name:{type:"string"},x:{type:"number"},y:{type:"number"},z:{type:"number"},yaw:{type:"number"},scale:{type:"number"}},required:["name","x","y","z"],additionalProperties:false} },
  { name: "unreal_save_level", description: "Save the currently open Unreal level.", inputSchema: {type:"object",properties:{},additionalProperties:false} }
] }));
server.setRequestHandler(CallToolRequestSchema, async request => {
  const name = request.params.name;
  const args = request.params.arguments ?? {};
  if (name === "unreal_status") return { content: [{ type: "text", text: JSON.stringify(await getStatus(), null, 2) }] };
  const map = { unreal_create_point_light: "create_point_light", unreal_create_spot_light: "create_spot_light", unreal_create_cube: "create_cube", unreal_set_actor_transform: "set_actor_transform", unreal_save_level: "save_level" };
  const command = map[name];
  if (!command || !allowed.has(command)) throw new Error("Unsupported command");
  try {
    const message = await dispatch(command, args);
    return { content: [{ type: "text", text: message }] };
  } catch (error) {
    return { isError: true, content: [{ type: "text", text: String(error.message || error) }] };
  }
});
await server.connect(new StdioServerTransport());
