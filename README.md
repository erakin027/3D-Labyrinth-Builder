# 3D Labyrinth Builder

An interactive 3D labyrinth built using **JavaScript and WebGL**, featuring real-time rendering, interactive maze editing, multiple camera perspectives, advanced lighting and texture mapping, and a physics-based Rube Goldberg machine.

The project brings together core computer graphics concepts, including 3D transformations, shader programming, hierarchical scene graphs, procedural animation, and collision detection.

## Overview

The application allows users to design and navigate a 3D labyrinth containing obstacles and interactive elements. It extends the labyrinth with a Rube Goldberg machine (RGM), where a sequence of mechanical interactions triggers a chain reaction that ultimately reveals the next path through the maze.

The rendering pipeline supports multiple shading models, configurable light sources, material properties, and procedural texture mapping. The Rube Goldberg machine uses a hierarchical scene graph to manage object dependencies and collision-driven animation.

## Features

### 1. Interactive 3D Labyrinth

- Modular maze construction using wall and floor blocks arranged on a 3D grid.
- Interactive maze editing through a top-down design interface.
- Importing and rendering 3D mesh models, including Stanford Bunny, Armadillo, and other custom models.
- Object selection and manipulation using translation, rotation, and scaling.
- Quaternion-based rotations and virtual trackball interaction.
- Three viewing modes:
  - **Top View:** Design and rearrange the maze.
  - **World View:** Explore the complete 3D scene.
  - **Player View:** Navigate through the labyrinth from a first-person perspective.
- Maze path validation and persistent save/load functionality.

### 2. Real-Time Lighting and Shading

- Implementation of **Gouraud and Phong shading** using custom GLSL shaders.
- Interactive switching between per-vertex and per-fragment shading.
- Blinn-Phong local illumination model.
- Support for multiple light sources, including point and spotlight illumination.
- Interactive control over diffuse, specular, and ambient material properties.
- Adjustable shininess and material presets.
- Visual light-source markers to inspect lighting positions and effects.

### 3. Texture Mapping

- Procedural checkerboard texture generation directly in the fragment shader.
- Spherical and cylindrical texture coordinate mapping.
- Wood-grain image texture mapping.
- Adjustable checkerboard density.
- Per-object or global material and texture configuration.

### 4. Rube Goldberg Machine

A physics-based mechanical sequence is integrated into an open area of the labyrinth.

The machine consists of seven interconnected animation stages:

1. **Ramp Roll:** A silver marble rolls down an inclined ramp and collides with a larger ball.
2. **Ball Interaction:** The larger ball rolls forward and triggers a domino sequence.
3. **Domino Chain:** A series of eight dominoes topple through successive collisions.
4. **Free Fall:** A smaller ball falls under gravity and lands inside a bucket.
5. **Seesaw Mechanism:** The bucket's movement causes a seesaw assembly to rotate.
6. **Gear Mechanism:** Interconnected gears rotate through gear constraints, releasing a gate.
7. **Final Ball:** A final ball rolls down a chute, activates the exit mechanism, and opens the next passage through the labyrinth.

The animation includes gravity-driven motion, rotational dynamics, friction, collision detection, and collision-triggered state transitions.

### 5. Hierarchical Scene Graph

A custom scene graph manages the relationships and transformations between objects in the animated environment.

- Hierarchical parent-child relationships between mechanical components.
- Local transformations represented using translation, rotation, and scale.
- Cached world transformation matrices.
- Transform constraints for dependent objects.
- Parent-relative animation for assemblies such as the seesaw and gear mechanisms.
- Dynamic camera and lighting dependencies.

The scene graph allows complex mechanical assemblies to be animated through transformations of their parent nodes rather than independently updating every component.

### 6. Dynamic Cameras and Lighting

Three camera perspectives are available during the Rube Goldberg animation:

- **Spectator Camera:** Observes the complete machine from the entrance.
- **Ball Camera:** Follows the currently active moving object.
- **Top Camera:** Provides an orthographic overview of the open area.

The machine also features three independently controllable light sources:

- Fixed point light illuminating the open space.
- Stationary spotlight illuminating the centre of the machine.
- Tracking spotlight following the currently active animated object.

## Technology Stack

- **Languages:** JavaScript, GLSL
- **Graphics API:** WebGL
- **Rendering:** Custom vertex and fragment shaders
- **3D Mathematics:** Transformation matrices, quaternions, virtual trackball
- **Animation:** Procedural animation and physics-based motion
- **Collision Detection:** Sphere-sphere and sphere-oriented bounding box (OBB) collision tests
- **Architecture:** Hierarchical scene graph with parent-child transformations

No external graphics framework is required; the rendering pipeline and graphics functionality are implemented using WebGL.

## Running the Project

The project is designed to run directly in a modern browser.

1. Clone the repository:

   ```bash
   git clone https://github.com/YOUR_USERNAME/3D-Labyrinth-Builder.git
   ```

2. Navigate to the project directory:

   ```bash
   cd 3D-Labyrinth-Builder
   ```

3. Open `index.html` in a WebGL-compatible browser.

Alternatively, start a local HTTP server:

   ```bash
   python3 -m http.server 8000
   ```

   Then visit:

   ```text
   http://localhost:8000
   ```

## Controls

### Labyrinth Navigation

| Key | Action |
|---|---|
| `1` | Top View |
| `2` | World View |
| `3` | Player View |
| `A` | Toggle coordinate axes |
| `L` | Toggle live obstacles |
| `V` | Validate maze path |
| `C` | Reset cameras |
| `H` | Toggle help |

### Shading, Lighting and Textures

| Key | Action |
|---|---|
| `G` | Toggle Gouraud / Phong shading |
| `T` | Cycle texture mapping modes |
| `I` | Change checkerboard density |
| `U` | Toggle per-object / global material editing |
| `J` | Show / hide light markers |
| `K` | Toggle single / multiple light sources |
| `7`, `8`, `9` | Toggle individual light sources |
| `[`, `]` | Select material property |
| `-`, `=` | Decrease / increase selected property |

### Rube Goldberg Machine

| Key | Action |
|---|---|
| `4` | Spectator Camera |
| `5` | Ball Camera |
| `6` | Top Camera |
| `R` | Run / restart machine |
| `P` | Pause animation |
| `,`, `.` | Decrease / increase animation speed |
| `Q` | Show / hide collision volumes |

Additional controls are available through the on-screen interface.

## Project Structure

```text
3D-Labyrinth-Builder/
│
├── assets/
│   ├── models/
│   └── textures/
│
├── screenshots/
│
├── src/
│   ├── anim/
│   │   ├── steps/
│   │   ├── collision.js
│   │   ├── physics.js
│   │   └── rgmController.js
│   │
│   ├── camlight/
│   │
│   ├── lighting/
│   │
│   ├── texture/
│   │
│   ├── shading/
│   │
│   ├── scene/
│   │
│   ├── rgm/
│   │
│   ├── main.js
│   ├── renderer.js
│   ├── maze.js
│   ├── player.js
│   ├── camera.js
│   ├── primitives.js
│   └── ...
│
├── index.html
├── style.css
└── CONTRIBUTIONS.txt
```

## Screenshots

### Labyrinth Design and Navigation

| Top View | World View |
|---|---|
| ![Top View](screenshots/top_view.png) | ![World View](screenshots/world_view.png) |

### Rube Goldberg Machine

| Spectator View | Machine Overview |
|---|---|
| ![Machine Start](screenshots/spectatorcam_start.png) | ![RGM Top View](screenshots/rgm_topview.png) |

### Animation and Camera Perspectives

| Ball Camera | Final Ball |
|---|---|
| ![Ball Camera](screenshots/ballcam_marble.png) | ![Final Ball](screenshots/ballcam_final.png) |

## Academic Context

Developed as part of **CSE606: Computer Graphics** at the International Institute of Information Technology Bangalore (IIIT-B), Term 1, 2026–27.

The project explores practical applications of 3D rendering, shader programming, lighting models, texture mapping, hierarchical transformations, procedural animation, and collision detection.
