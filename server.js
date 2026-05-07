// FitLink alpha server — shared data for you + Kang Kang.
// Stores data in a JSON file. Serves the built SPA.
// Usage: bun server.js

const DATA_FILE = "./data.json";
const PORT = 3000;

function load() {
  try {
    return JSON.parse(require("fs").readFileSync(DATA_FILE, "utf-8"));
  } catch {
    return { users: [], workouts: [], signals: [], matches: [] };
  }
}

function save(data) {
  require("fs").writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function serveFile(path) {
  const fs = require("fs");
  const fullPath = `./dist${path}`;
  try {
    const content = fs.readFileSync(fullPath);
    const ext = path.split(".").pop();
    const types = {
      html: "text/html",
      js: "application/javascript",
      css: "text/css",
      svg: "image/svg+xml",
      json: "application/json",
      png: "image/png",
    };
    return new Response(content, {
      headers: { "Content-Type": types[ext] || "text/plain" },
    });
  } catch {
    // SPA fallback: serve index.html for client-side routing
    return new Response(fs.readFileSync("./dist/index.html"), {
      headers: { "Content-Type": "text/html" },
    });
  }
}

async function handleAPI(req) {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method;
  const db = load();

  // CORS
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (method === "OPTIONS") {
    return new Response(null, { headers });
  }

  try {
    // GET /api/data — full sync
    if (path === "/api/data" && method === "GET") {
      return new Response(JSON.stringify(db), { headers });
    }

    // POST /api/users — register
    if (path === "/api/users" && method === "POST") {
      const user = await req.json();
      if (db.users.find((u) => u.id === user.id)) {
        return new Response(JSON.stringify({ error: "exists" }), { headers, status: 409 });
      }
      db.users.push(user);
      save(db);
      return new Response(JSON.stringify(user), { headers, status: 201 });
    }

    // GET /api/users/:id
    const userMatch = path.match(/^\/api\/users\/(.+)$/);
    if (userMatch && method === "GET") {
      const user = db.users.find((u) => u.id === userMatch[1]);
      if (!user) return new Response(JSON.stringify({ error: "not found" }), { headers, status: 404 });
      return new Response(JSON.stringify(user), { headers });
    }

    // POST /api/workouts — save workout
    if (path === "/api/workouts" && method === "POST") {
      const workout = await req.json();
      db.workouts.unshift(workout);
      save(db);
      return new Response(JSON.stringify(workout), { headers, status: 201 });
    }

    // GET /api/workouts?gym=X
    if (path === "/api/workouts" && method === "GET") {
      const gym = url.searchParams.get("gym");
      let result = db.workouts;
      if (gym) result = result.filter((w) => w.gym === gym);
      return new Response(JSON.stringify(result), { headers });
    }

    // POST /api/signals — send signal
    if (path === "/api/signals" && method === "POST") {
      const signal = await req.json();
      // Dedup
      if (db.signals.find((s) => s.fromUserId === signal.fromUserId && s.toWorkoutId === signal.toWorkoutId)) {
        return new Response(JSON.stringify({ error: "duplicate" }), { headers, status: 409 });
      }
      db.signals.push(signal);

      // Check for mutual match
      const targetWorkout = db.workouts.find((w) => w.id === signal.toWorkoutId);
      let match = null;
      if (targetWorkout) {
        const fromUserWorkouts = db.workouts.filter((w) => w.userId === signal.fromUserId);
        for (const w of fromUserWorkouts) {
          const reverse = db.signals.find(
            (s) => s.fromUserId === targetWorkout.userId && s.toWorkoutId === w.id
          );
          if (reverse) {
            match = {
              id: crypto.randomUUID(),
              userA: signal.fromUserId,
              userB: targetWorkout.userId,
              createdAt: new Date().toISOString(),
            };
            db.matches.push(match);
            break;
          }
        }
      }

      save(db);
      return new Response(JSON.stringify({ signal, match }), { headers, status: 201 });
    }

    // GET /api/matches?user=X
    if (path === "/api/matches" && method === "GET") {
      const userId = url.searchParams.get("user");
      let result = db.matches;
      if (userId)
        result = result.filter((m) => m.userA === userId || m.userB === userId);
      return new Response(JSON.stringify(result), { headers });
    }

    return new Response(JSON.stringify({ error: "not found" }), { headers, status: 404 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { headers, status: 500 });
  }
}

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      return handleAPI(req);
    }
    // Serve SPA
    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    return serveFile(path);
  },
});

console.log(`FitLink running at http://localhost:${PORT}`);
console.log("Share with Kang Kang: http://<your-ip>:" + PORT);
