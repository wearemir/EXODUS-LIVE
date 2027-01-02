import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";

const root = path.join(os.homedir(), "Documents", "EXODUS-Control-Bridge");
const queueFile = path.join(root, "commands.jsonl");
const statusFile = path.join(root, "status.json");
const allowed = new Set(["status", "create_point_light", "create_spot_light", "create_cube", "set_actor_transform", "save_level"]);
await fs.mkdir(root, { recursive: true });

const server = new Server({ name: "exodus-control-bridge", version: "0.1.0" }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [
  { name: "unreal_status", description: "Read whether the EXODUS Unreal Editor bridge is running and the current level.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
  { name: "unreal_create_point_light", description: "Create a point light in the active Unreal level.", inputSchema: { type: "object", properties: { name: {type:"string"}, x:{type:"number"}, y:{type:"number"}, z:{type:"number"}, intensity:{type:"number"}, color:{type:"array",items:{type:"number"},minItems:3,maxItems:3} }, required:["name","x","y","z"], additionalProperties:false } },
  { name: "unreal_create_spot_light", description: "Create a spot light in the active Unreal level.", inputSchema: { type: "object", properties: { name:{type:"string"}, x:{type:"number"}, y:{type:"number"}, z:{type:"number"}, intensity:{type:"number"}, inner_cone:{type:"number"}, outer_cone:{type:"number"} }, required:["name","x","y","z"], additionalProperties:false } },
  { name: "unreal_create_cube", description: "Create a basic cube mesh actor in the active Unreal level.", inputSchema: { type:"object", properties:{name:{type:"string"},x:{type:"number"},y:{type:"number"},z:{type:"number"},scale:{type:"number"}}, required:["name","x","y","z"], additionalProperties:false } },
  { name: "unreal_set_actor_transform", description: "Set location, rotation and uniform scale of an actor by its exact label.", inputSchema: {type:"object",properties:{name:{type:"string"},x:{type:"number"},y:{type:"number"},z:{type:"number"},yaw:{type:"number"},scale:{type:"number"}},required:["name","x","y","z"],additionalProperties:false} },
  { name: "unreal_save_level", description: "Save the currently open Unreal level.", inputSchema: {type:"object",properties:{},additionalProperties:false} }
] }));
server.setRequestHandler(CallToolRequestSchema, async request => {
  const name=request.params.name;
  const args=request.params.arguments ?? {};
  const map={unreal_status:"status",unreal_create_point_light:"create_point_light",unreal_create_spot_light:"create_spot_light",unreal_create_cube:"create_cube",unreal_set_actor_transform:"set_actor_transform",unreal_save_level:"save_level"};
  const command=map[name];
  if(!allowed.has(command)) throw new Error("Unsupported command");
  if(name==="unreal_status"){
    try { const status=JSON.parse(await fs.readFile(statusFile,"utf8")); return {content:[{type:"text",text:JSON.stringify(status,null,2)}]}; }
    catch { return {content:[{type:"text",text:"Unreal bridge is not running yet. Start the EXODUS bridge script inside Unreal Editor."}]}; }
  }
  const id=randomUUID();
  await fs.appendFile(queueFile,JSON.stringify({id,command,args,createdAt:new Date().toISOString()})+"\n","utf8");
  return {content:[{type:"text",text:`Queued ${command} (${id}). Unreal Editor must be open with the EXODUS bridge script running. Check unreal_status for connection state.`}]};
});
const transport=new StdioServerTransport();
await server.connect(transport);
