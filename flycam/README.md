# Mia FlyCam WASD 1.2

CEP panel for navigating an After Effects camera with keyboard and mouse. Connect an existing selected camera or create a new one. The panel adds a 3D null rig and provides keyframe and detach controls.

## Controls

| Input | Action |
| --- | --- |
| W / S | Forward / backward |
| A / D | Left / right |
| Q / E | Down / up |
| Arrow keys | Yaw / pitch |
| Z / C | Roll |
| Left mouse drag | Look around |
| Shift | 3x speed |
| Esc | Stop control |

Click the control pad to focus it. Keyboard input works while the panel has focus. Adjust movement speed, rotation speed and mouse sensitivity in the panel.

## Installation

This is an unsigned CEP extension intended for After Effects 2025. Copy this folder, containing `CSXS`, `index.html`, `panel.js`, `style.css` and `jsx`, to the Adobe CEP extensions directory for your user account. On Windows this is `%APPDATA%\Adobe\CEP\extensions\com.mia.aeflycam`. Restart After Effects and look under Window > Extensions (Legacy) > Mia FlyCam WASD. Unsigned CEP extensions may require Adobe's development setup or signing. This package does not change system security settings. For distribution, sign the extension using Adobe's CEP packaging guidance.

Enable the After Effects scripting preference to allow scripts to write files and access network if required by your installation. Save a project copy before connecting a rig.

## Existing camera

Select a camera layer in the timeline and click Connect selected camera. The rig uses the selected camera and leaves its name and camera options in place. Click Detach to remove the rig. Complex expressions and existing parenting can affect the result. Inspect the camera at multiple frames before using it in production.

## Development

The panel runs in CEP and communicates with After Effects through `evalScript`. `jsx/host.jsx` contains the host operations. The source has not been tested inside After Effects as part of this publication.

## License

See the repository's MIT license.
