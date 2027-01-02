# EXODUS CONTROL BRIDGE

A first-stage local MCP bridge for controlled Unreal Editor automation.

## What it does
- Exposes a small allowlisted set of Unreal Editor actions over MCP stdio.
- Queues commands in `%USERPROFILE%/Documents/EXODUS-Control-Bridge/commands.jsonl`.
- The Unreal Python script polls that queue and executes editor actions.
- No network listener is opened. The MCP server communicates over stdio.

## Current commands
- Read bridge status.
- Create point lights and spot lights.
- Create basic cube mesh actors.
- Move/rotate/scale an actor by exact label.
- Save the current level.

This is an initial foundation, not a complete autonomous Unreal editor. It does not yet import marketplace assets, author complex materials, build Niagara systems, or test rendered output. Those capabilities can be added incrementally.

## Setup (Windows)
1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Add the folder's `server.js` to an MCP-compatible host using command `node` and arguments `["C:\\path\\to\\EXODUS-LIVE\\tools\\exodus-control-bridge\\server.js"]`.
4. In Unreal Engine, enable **Python Editor Script Plugin** and restart the editor.
5. Open the Python console and execute:
   `exec(open(r"C:\\path\\to\\EXODUS-LIVE\\tools\\exodus-control-bridge\\unreal\\exodus_bridge.py").read())`
6. Keep Unreal open and run the MCP server in the configured host.

## Safety
Only the listed tools/actions are exposed. Commands operate on the currently open level. Save is an explicit command. Keep the MCP server private to your local machine and only connect it to a trusted assistant host.
