# 🏎️ MYGTA ESCAPE — Police Chase Game

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Canvas](https://img.shields.io/badge/Canvas_2D-000000?style=for-the-badge&logo=html5&logoColor=white)

> **A high-end, top-down open-world police escape game powered by A\* pathfinding AI.**

A thrilling GTA-inspired browser game where you're a criminal on the run. Outmaneuver intelligent police units that use the **A\* (A-star) pathfinding algorithm** to hunt you through a procedurally generated city. Strategy, speed, and driving skill determine survival.

---

## 🎮 Play Now

```bash
# Clone the repo
git clone https://github.com/abhilashgsh/MYGTA-ESCAPE.git
cd MYGTA-ESCAPE

# Start local server
npm run dev
```

Then open **http://localhost:3000** in your browser.

> Or simply open `index.html` directly in Chrome/Edge.

---

## 🕹️ Controls

| Key | Action |
|-----|--------|
| `W` / `↑` | Accelerate |
| `S` / `↓` | Brake / Reverse |
| `A` / `←` | Steer Left |
| `D` / `→` | Steer Right |
| `Space` | Boost (speed burst) |
| `Shift` | Drift (handbrake) |
| `E` | Switch Vehicle |
| `P` | Pause |
| `R` | Restart (game over screen) |

---

## ✨ Features

### 🧠 A\* Pathfinding Police AI
- Police calculate the **shortest path** through the city road network using the A\* algorithm
- **Min-heap priority queue** for optimal performance
- **Euclidean distance heuristic** for path estimation
- Paths recalculated dynamically as the player moves
- **Predictive interception** at high wanted levels — police target where you're *heading*, not where you *are*
- Multi-agent coordination: chase, intercept, and flanking behaviors

### 🚗 Vehicle System
| Vehicle | Speed | Handling | Durability | Best For |
|---------|-------|----------|------------|----------|
| 🏎️ Sports Car | ★★★★★ | ★★★ | ★★ | Highway escapes |
| 🏍️ Motorcycle | ★★★★ | ★★★★★ | ★ | Alley shortcuts |
| 🚛 Heavy Truck | ★★★ | ★★ | ★★★★★ | Ramming through |

- Drift mechanics (hold Shift while turning)
- Boost system with recharging gauge
- Vehicle damage affects performance
- Switch between vehicles with `E`

### 🚔 Police System
- **3 unit types**: Patrol Cars, Bikes, Heavy SUVs
- **5-star wanted level** that escalates over time
- Higher wanted = more units + smarter AI + predictive paths
- Escape mechanic: stay hidden for 5 seconds to lower wanted level

### 🌆 Open World City
- **120×120 tile** procedurally generated city (3840×3840 px)
- Highways, main roads, alleys, and shortcuts
- Parks with trees and colored building zones
- 40+ dynamic traffic vehicles
- Building collision detection

### 🎨 Visual Effects
- Day/night cycle with dynamic lighting
- Rain weather system with particle effects
- Drift trail marks on roads
- Speed lines at high velocity
- Screen shake on collisions
- Police light flashing with glow effects
- Headlight beams at night

### 🔊 Audio
- Procedural engine sound (pitch varies with speed)
- Distance-based police sirens
- Collision crash effects
- All generated via Web Audio API — no external files needed

### 📊 HUD
- **Minimap** with player/police tracking
- **Analog speedometer** with needle gauge
- **5-star wanted level** indicator with glow
- Health bar and boost gauge
- Vehicle info display

---

## 🏗️ Architecture

```
MYGTA-ESCAPE/
├── index.html      # HTML shell + CSS overlays
├── config.js       # Game constants & vehicle stats
├── utils.js        # A* algorithm + min-heap + utilities
├── map.js          # Procedural city generation + graph building
├── audio.js        # Web Audio API sound system
├── entities.js     # Player physics, police AI, traffic, collisions
├── render.js       # Rendering engine + HUD + visual effects
├── game.js         # Game loop, input, state management
└── package.json    # npm dev server script
```

### A\* Implementation Details

```
Road Network Graph:
  • Nodes = Road intersections (~169+ nodes)
  • Edges = Road segments between intersections
  • Cost  = Euclidean distance × road type modifier

Police AI Loop:
  1. Find nearest graph node to police unit
  2. Find nearest graph node to player (or predicted position)
  3. Run A*(start, target) → shortest path
  4. Follow path node-by-node with steering
  5. Recalculate every 40-80 frames
```

---

## ⚙️ Difficulty Levels

| Difficulty | Police Speed | Reaction Time | Wanted Growth |
|------------|-------------|---------------|---------------|
| **Easy** | 75% | Slow | 60% rate |
| **Medium** | 100% | Normal | 100% rate |
| **Hard** | 115% | Fast | 150% rate + prediction |

---

## 🛠️ Tech Stack

- **HTML5 Canvas** — 2D rendering engine
- **Vanilla JavaScript** — zero dependencies
- **Web Audio API** — procedural sound generation
- **A\* Pathfinding** — police AI navigation
- **CSS3** — UI overlays with glassmorphism
- **Google Fonts** — Orbitron + Rajdhani

---

## 📄 License

MIT License — feel free to use, modify, and distribute.

---

<p align="center">
  <b>🚔 Can you outrun the A\* algorithm? 🏎️</b>
</p>
