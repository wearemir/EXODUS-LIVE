# EXODUS CONTROL BRIDGE

A local, allowlisted MCP bridge for controlled Unreal Editor automation.

## Intended EXODUS LIVE result
The target workflow is to:
- Bring a live camera feed of the DJ into the virtual booth, with green-screen removal and adjustable framing.
- Analyse a live audio input and drive stage lighting, LED visuals, lasers and impact effects from the music.
- Build and adjust the stage and its lighting inside Unreal through approved editor commands.

**Important:** this bridge does not itself capture the DJ camera or analyse audio. Those are runtime features of EXODUS LIVE that must be implemented and tested separately. The current bridge automates a small set of Unreal Editor scene actions.

## What it does
- Exposes a small allowlisted set of Unreal Editor actions over MCP stdio.
- Writes each command to its own JSON file in `%USERPROFILE%/Documents/EXODUS-Control-Bridge/commands`.
- Unreal's Python script polls on the editor thread twice per second, executes commands, writes an acknowledgement, and removes the command file. Old commands therefore won't replay after an Unreal restart.
- Reports a live heartbeat; a stale status file is not treated as an active connection.
- Waits up to 12 seconds for command acknowledgement and returns success/failure where available.
- Does not open a network listener or expose arbitrary shell/Python execution.

## Available commands
- Read bridge status.
- Create point lights and spot lights.
- Create basic cube mesh actors.
- Move/rotate/scale an actor by exact label.
- Save the current level.

## Setup (Windows)
1. Install Node.js 20 or newer.
2. Open a terminal in this folder and run `npm install`.
3. Configure your MCP-compatible host to launch `node` with the full path to `server.js` as its argument.
4. In Unreal Engine, enable **Python Editor Script Plugin** and restart the editor.
5. Open Unreal's Python console and run the command below, replacing the path with the actual location of this repository:
   `exec(open(r"C:\\path\\to\\EXODUS-LIVE\\tools\\exodus-control-bridge\\unreal\\exodus_bridge.py").read())`
6. Keep Unreal open and leave the Python bridge script running in the editor session.
7. Call `unreal_status`. It should report `connected: true` and the current level.

## Limitations
This is an initial editor automation foundation, not a complete autonomous Unreal editor. It does not yet import assets, author complex materials, build Niagara systems, or validate rendered output. Live camera compositing and real-time audio analysis still need to be implemented and tested in the EXODUS LIVE runtime.

## Safety
Only the listed tools/actions are exposed. Commands operate on the currently open level. Saving is explicit. Keep the MCP server private to your local machine and connect it only to a trusted assistant host.
