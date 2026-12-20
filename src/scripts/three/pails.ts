// Rotating product shelf. Each model's shape follows the real factory packaging:
// two-component kit (sack + jerrycan), sack, jerrycan, pail, roll, bottle. Labels are drawn ourselves (not the real factory design).
// If `photo` is set in products.ts, the real product photo is used instead.
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { type Product, PRODUCTS } from "../../data/products";
import { $, hooks, lerp, state } from "../state";
import { selectProduct } from "../ui";
import { createStage, ctex, glowTex, THREE } from "./core";

// Astro hashes font-family names, so canvas text must use the generated CSS variable value.
function resolveFontFamilies() {
  const read = (variable: string, fallback: string) => {
    const raw = getComputedStyle(document.documentElement)
      .getPropertyValue(variable)
      .split(",")[0]
      .trim()
      .replace(/^["']|["']$/g, "");
    return `"${raw || fallback}"`;
  };
  return {
    mono: read("--font-jetbrains", "JetBrains Mono"),
    display: read("--font-big-shoulders", "Big Shoulders Display"),
  };
}

type Mat = THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
type Item = {
  g: THREE.Group;
  labels: Mat[];
  a: number;
  yOff: number;
  k: number;
  photo: boolean;
  shadow: THREE.Mesh;
};

export function initPails() {
  const el = $("#pailStage");
  const S = createStage(el, $<HTMLCanvasElement>("#pailGL"), 30);
  if (!S) {
    el.hidden = true;
    el.closest(".prod3d")?.classList.add("no-3d");
    return;
  }

  // A neutral studio environment gives plastic lids, coated paper and metal handles
  // distinct reflections without changing the site's blueprint lighting.
  const pmrem = new THREE.PMREMGenerator(S.renderer);
  const room = new RoomEnvironment();
  S.scene.environment = pmrem.fromScene(room, 0.04, 0.1, 100, {
    size: 64,
  }).texture;
  S.scene.environmentIntensity = 0.38;
  S.renderer.toneMappingExposure = 0.9;
  // Keep the front label in focus even when the viewport changes aspect ratio.
  const fog = new THREE.Fog(0x101923, 7, 14);
  S.scene.fog = fog;
  room.dispose();
  pmrem.dispose();

  const fonts = resolveFontFamilies();
  const N = PRODUCTS.length,
    STEP = (Math.PI * 2) / N,
    R = 3.3,
    FLOOR = -0.72;
  const ring = new THREE.Group();
  S.scene.add(ring);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(R + 2.4, 64),
    new THREE.MeshBasicMaterial({
      map: glowTex(),
      transparent: true,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR;
  S.scene.add(floor);
  const ringLine = new THREE.Mesh(
    new THREE.RingGeometry(R - 0.02, R + 0.02, 128),
    new THREE.MeshBasicMaterial({
      color: 0x4a9fec,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  ringLine.rotation.x = -Math.PI / 2;
  ringLine.position.y = FLOOR + 0.01;
  S.scene.add(ringLine);

  const std = (o: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05, ...o });
  const colors = (p: Product) =>
    p.brand === "Mapei"
      ? { bg: "#0b5fb4", fg: "#ffffff", acc: "#8fdcf5" }
      : { bg: "#e9ecee", fg: "#121417", acc: "#0b5fb4" };

  function mapeiMark(
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    color = "#0b5fb4",
  ) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-115, 18);
    g.lineTo(-75, -28);
    g.lineTo(-35, 18);
    g.closePath();
    g.stroke();
    g.beginPath();
    g.arc(-75, 4, 13, 0, Math.PI * 2);
    g.stroke();
    g.font = `900 58px ${fonts.display}, Impact, sans-serif`;
    g.textAlign = "left";
    g.fillText("MAPEI", -24, 22);
    g.restore();
  }

  function mosaic(g: CanvasRenderingContext2D, w: number, h: number) {
    const cubeColors = ["#ef4438", "#f3ca29", "#2c9b62", "#72519b", "#e67632"];
    g.save();
    g.strokeStyle = "rgba(255,255,255,.82)";
    g.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(w * 0.35, h + 18, 52 + i * 22, Math.PI, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 15; i++) {
      const x = w * 0.2 + ((i * 67) % Math.round(w * 0.72));
      const y = h - 18 - ((i * 31) % 76);
      const size = 24 + (i % 3) * 9;
      g.save();
      g.translate(x, y);
      g.rotate(((i % 5) - 2) * 0.1);
      g.fillStyle = cubeColors[i % cubeColors.length];
      g.strokeStyle = "rgba(255,255,255,.9)";
      g.lineWidth = 2;
      g.fillRect(-size / 2, -size / 2, size, size);
      g.strokeRect(-size / 2, -size / 2, size, size);
      g.restore();
    }
    g.restore();
  }

  /** Wrap-around artwork based on the real pail and roll packaging. */
  function wrapLabel(p: Product, sub?: string) {
    return ctex(1024, 330, (g, w, h) => {
      g.textAlign = "center";
      if (p.name === "Bondcrete") {
        g.fillStyle = "#173d2a";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#101312";
        g.fillRect(0, 0, w, 66);
        g.fillRect(0, h - 46, w, 46);
        g.strokeStyle = "#e9ede7";
        g.lineWidth = 3;
        g.strokeRect(8, 8, w - 16, h - 16);
        g.fillStyle = "#c9282f";
        g.beginPath();
        g.roundRect(w / 2 - 92, 12, 184, 52, 8);
        g.fill();
        g.fillStyle = "#ffffff";
        g.font = `700 34px ${fonts.mono}, monospace`;
        g.fillText("bondall", w / 2, 49);
        g.beginPath();
        g.moveTo(w / 2 - 260, 105);
        g.quadraticCurveTo(w / 2, 55, w / 2 + 260, 105);
        g.lineTo(w / 2 + 235, 190);
        g.quadraticCurveTo(w / 2, 140, w / 2 - 235, 190);
        g.closePath();
        g.fill();
        g.fillStyle = "#111512";
        g.font = `900 76px ${fonts.display}, Impact, sans-serif`;
        g.fillText("BONDCRETE", w / 2, 160, 300);
        g.fillStyle = "#ffffff";
        g.font = `700 24px ${fonts.mono}, monospace`;
        g.fillText("UNIVERSAL BONDING & SEALING AGENT", w / 2, 229, 520);
        g.font = `500 20px ${fonts.mono}, monospace`;
        g.fillText(`THE SOLUTION IS BONDALL · ${sub ?? ""}`, w / 2, h - 15);
        return;
      }
      if (p.name === "Aquaflex Roof 77") {
        g.fillStyle = "#f4f5f1";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#0875ba";
        g.fillRect(0, 0, w, 158);
        g.fillStyle = "#d9e6ef";
        g.fillRect(0, 158, w, 5);
        g.textAlign = "left";
        mapeiMark(g, w / 2 - 154, 45, 0.4, "#ffffff");
        g.textAlign = "center";
        g.fillStyle = "#ffffff";
        g.font = `italic 900 64px ${fonts.display}, Impact, sans-serif`;
        g.fillText("Aquaflex", w / 2, 88, 330);
        g.fillStyle = "#d92f36";
        g.strokeStyle = "#ffffff";
        g.lineWidth = 5;
        g.font = `italic 900 58px ${fonts.display}, Impact, sans-serif`;
        g.strokeText("Roof 77", w / 2, 148, 270);
        g.fillText("Roof 77", w / 2, 148, 270);
        // Simple roof-and-foliage illustration echoes the factory label without a photo card.
        g.fillStyle = "#386c3b";
        for (let i = 0; i < 18; i++) {
          g.beginPath();
          g.arc((i * 71) % w, 210 + (i % 3) * 10, 47, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#e8e5d9";
        g.fillRect(w / 2 - 180, 188, 360, 78);
        g.fillStyle = "#faf9ef";
        g.beginPath();
        g.moveTo(w / 2 - 225, 202);
        g.lineTo(w / 2, 158);
        g.lineTo(w / 2 + 225, 202);
        g.closePath();
        g.fill();
        g.fillStyle = "#263b48";
        g.fillRect(w / 2 - 28, 214, 56, 52);
        g.fillStyle = "#0b5fb4";
        g.font = `700 22px ${fonts.mono}, monospace`;
        g.fillText(
          `READY-TO-USE FLEXIBLE ROOF MEMBRANE · ${sub ?? ""}`,
          w / 2,
          h - 18,
          365,
        );
        return;
      }
      const c = colors(p);
      g.fillStyle = c.bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,.08)";
      for (let x = 0; x < w; x += 18) g.fillRect(x, 0, 2, h);
      if (p.brand === "Mapei") mapeiMark(g, w / 2, 54, 0.65, "#ffffff");
      else {
        g.fillStyle = c.fg;
        g.font = `700 36px ${fonts.mono}, monospace`;
        g.fillText(p.brand, w / 2, 60);
      }
      g.fillStyle = c.fg;
      nameLines(g, p.name, w / 2, 168, 190, 430, 104, 78);
      g.font = `500 20px ${fonts.mono}, monospace`;
      g.fillText(
        p.name === "Mapeband" ? "ELASTIC WATERPROOFING TAPE" : (sub ?? ""),
        w / 2,
        h - 48,
      );
      g.fillStyle = c.acc;
      g.fillRect(0, h - 28, w, 8);
    });
  }

  /** Front-face artwork for sacks and liquid-component jerrycans. */
  function flatLabel(p: Product, sub: string, compact = false) {
    if (p.brand === "Bondall") {
      return ctex(512, 512, (g, w, h) => {
        g.fillStyle = "#101415";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#c9232c";
        g.beginPath();
        g.roundRect(w / 2 - 105, 28, 210, 66, 8);
        g.fill();
        g.fillStyle = "#ffffff";
        g.textAlign = "center";
        g.font = `700 42px ${fonts.mono}, monospace`;
        g.fillText("bondall", w / 2, 75);
        g.fillStyle = "#7ca9c2";
        g.fillRect(48, 120, w - 96, 210);
        g.fillStyle = "#f2f0e7";
        g.beginPath();
        g.moveTo(100, 245);
        g.lineTo(256, 135);
        g.lineTo(412, 245);
        g.lineTo(412, 320);
        g.lineTo(100, 320);
        g.closePath();
        g.fill();
        g.fillStyle = "#31434a";
        for (const x of [155, 256, 357]) g.fillRect(x - 22, 230, 44, 70);
        g.fillStyle = "#c9232c";
        g.beginPath();
        g.moveTo(66, 210);
        g.quadraticCurveTo(256, 150, 446, 210);
        g.lineTo(430, 300);
        g.quadraticCurveTo(256, 240, 82, 300);
        g.closePath();
        g.fill();
        g.fillStyle = "#ffffff";
        g.font = `900 74px ${fonts.display}, Impact, sans-serif`;
        g.fillText(p.name.toUpperCase(), w / 2, 258, 340);
        g.font = `700 22px ${fonts.mono}, monospace`;
        if (p.name === "Silasec")
          g.fillText("PERMANENT WATERPROOFER", w / 2, 365);
        g.font = `500 26px ${fonts.mono}, monospace`;
        g.fillText(`THE SOLUTION IS BONDALL · ${sub}`, w / 2, 454);
      });
    }
    return ctex(512, compact ? 512 : 680, (g, w, h) => {
      const is88 = p.name === "Planiseal 88";
      g.fillStyle = is88 ? "#0879bb" : "#f4f4ef";
      g.fillRect(0, 0, w, h);
      if (is88) {
        g.fillStyle = "#159447";
        g.fillRect(0, 0, w, 44);
      } else {
        g.fillStyle = "#0874ba";
        g.fillRect(24, compact ? 104 : 170, w - 48, h - (compact ? 124 : 190));
      }
      mapeiMark(
        g,
        w / 2,
        compact ? 54 : 95,
        compact ? 0.92 : 1.16,
        is88 ? "#ffffff" : "#0b5fb4",
      );
      g.textAlign = "center";
      const nameColor = p.name === "Mapelastic" || is88 ? "#159447" : "#202326";
      g.fillStyle = nameColor;
      g.strokeStyle = "rgba(255,255,255,.92)";
      g.lineWidth = compact ? 3 : 5;
      const lines = p.name.toUpperCase().split(" ");
      const fontSize = compact ? 64 : 82;
      g.font = `italic 900 ${fontSize}px ${fonts.display}, Impact, sans-serif`;
      lines.forEach((line, i) => {
        const y = (compact ? 211 : 307) + i * fontSize * 0.96;
        g.strokeText(line, w / 2, y, w - 52);
        g.fillText(line, w / 2, y, w - 52);
      });
      g.fillStyle = "#ffffff";
      g.font = `700 ${compact ? 24 : 28}px ${fonts.mono}, monospace`;
      g.fillText(
        is88
          ? "OSMOTIC WATERPROOFING MORTAR"
          : "FLEXIBLE CEMENTITIOUS WATERPROOFING",
        w / 2,
        compact ? 314 : 438,
        w - 62,
      );
      if (p.shape === "kit" && sub !== "COMP. A") {
        g.fillStyle = "#ffffff";
        g.beginPath();
        g.roundRect(w - 138, compact ? 108 : 180, 108, 38, 5);
        g.fill();
        g.fillStyle = "#0b5fb4";
        g.font = `700 20px ${fonts.mono}, monospace`;
        g.fillText(
          compact ? "COMP. B" : "COMP. A",
          w - 84,
          compact ? 134 : 206,
        );
      }
      mosaic(g, w, h - (compact ? 20 : 34));
      if (!sub) return;
      g.fillStyle = "rgba(255,255,255,.94)";
      g.beginPath();
      g.roundRect(w / 2 - 82, h - 108, 164, 44, 6);
      g.fill();
      g.fillStyle = "#171a1c";
      g.font = `700 ${compact ? 25 : 30}px ${fonts.mono}, monospace`;
      g.fillText(sub, w / 2, h - 75);
    });
  }
  function nameLines(
    g: CanvasRenderingContext2D,
    name: string,
    x: number,
    y2: number,
    y1: number,
    maxW: number,
    fs1: number,
    fs2: number,
  ) {
    const words = name.toUpperCase().split(" ");
    const lines =
      words.length > 1 && name.length > 12
        ? [words.slice(0, -1).join(" "), words[words.length - 1]]
        : [name.toUpperCase()];
    let fs = lines.length > 1 ? fs2 : fs1;
    const setF = () =>
      (g.font = `900 ${fs}px ${fonts.display}, Impact, sans-serif`);
    setF();
    while (
      Math.max(...lines.map((l) => g.measureText(l).width)) > maxW &&
      fs > 36
    ) {
      fs -= 4;
      setF();
    }
    lines.forEach((l, i) =>
      g.fillText(l, x, (lines.length > 1 ? y2 : y1) + i * fs * 0.92),
    );
  }

  /** Pillow-shaped coated-paper sack with puffed walls and heat-sealed ends. */
  function sack(
    label: THREE.MeshStandardMaterial,
    w = 1.1,
    h = 1.45,
    d = 0.46,
  ) {
    const g = new THREE.Group();
    const geo = new THREE.BoxGeometry(w, h, d, 24, 24, 8);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / (w / 2),
        y = pos.getY(i) / (h / 2),
        z = pos.getZ(i);
      const belly = 1 + 0.22 * (1 - x * x) * (1 - y * y);
      const pinch = (1 - 0.48 * x * x) * (1 - 0.68 * Math.pow(Math.abs(y), 6));
      pos.setZ(i, z * pinch * belly);
      pos.setX(i, pos.getX(i) * (1 - 0.075 * Math.pow(Math.abs(y), 4)));
    }
    geo.computeVertexNormals();
    const paper = std({ color: 0xe9e8df, roughness: 0.88, metalness: 0 });
    label.roughness = 0.82;
    // BoxGeometry face order: +x, -x, +y, -y, +z, -z — artwork on the local -z face.
    const body = new THREE.Mesh(geo, [
      paper,
      paper,
      paper,
      paper,
      paper,
      label,
    ]);
    body.position.y = h / 2;
    g.add(body);
    const seamGeo = new RoundedBoxGeometry(w * 0.86, 0.045, d * 0.64, 2, 0.012);
    for (const y of [0.03, h - 0.03]) {
      const seam = new THREE.Mesh(seamGeo, paper);
      seam.position.y = y;
      g.add(seam);
    }
    const foldMat = std({ color: 0xc9c9c0, roughness: 0.95 });
    for (const side of [-1, 1]) {
      const fold = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, h * 0.78, d * 0.42),
        foldMat,
      );
      fold.position.set(side * w * 0.47, h * 0.51, 0);
      g.add(fold);
    }
    g.position.y = FLOOR;
    return g;
  }

  /** Rounded liquid jerrycan with an integrated closed handle, neck and ribbed cap. */
  function jerrycan(
    label: THREE.MeshStandardMaterial,
    bodyColor = 0x0b447f,
    capColor = 0xf2f2e9,
  ) {
    const g = new THREE.Group();
    const body = std({ color: bodyColor, roughness: 0.3, metalness: 0.02 });
    const shell = new THREE.Mesh(
      new RoundedBoxGeometry(0.72, 0.82, 0.48, 5, 0.075),
      body,
    );
    shell.position.y = 0.42;
    g.add(shell);
    const shoulder = new THREE.Mesh(
      new RoundedBoxGeometry(0.61, 0.15, 0.43, 4, 0.055),
      body,
    );
    shoulder.position.set(-0.025, 0.78, 0);
    g.add(shoulder);
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.052, 12, 40),
      body,
    );
    handle.scale.set(1.25, 0.65, 1);
    handle.position.set(-0.095, 0.91, 0);
    g.add(handle);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.095, 0.1, 32),
      body,
    );
    neck.position.set(0.225, 0.865, 0);
    g.add(neck);
    const capMat = std({ color: capColor, roughness: 0.4 });
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.098, 0.11, 32),
      capMat,
    );
    cap.position.set(0.225, 0.945, 0);
    g.add(cap);
    const capRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.098, 0.009, 6, 32),
      capMat,
    );
    capRim.rotation.x = Math.PI / 2;
    capRim.position.set(0.225, 0.9, 0);
    g.add(capRim);
    for (const side of [-1, 1]) {
      const rib = new THREE.Mesh(
        new RoundedBoxGeometry(0.022, 0.58, 0.018, 2, 0.007),
        body,
      );
      rib.position.set(side * 0.325, 0.42, -0.242);
      g.add(rib);
    }
    label.roughness = 0.48;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.53, 0.52), label);
    front.position.set(0, 0.42, -0.247);
    front.rotation.y = Math.PI;
    g.add(front);
    g.position.y = FLOOR;
    return g;
  }

  /** Tapered pail with separate label sleeve, rolled rims, lid and wire handle. */
  function pail(label: THREE.MeshStandardMaterial, p: Product) {
    const g = new THREE.Group();
    const bondall = p.brand === "Bondall";
    const bodyMat = std({
      color: bondall ? 0xe8e9e2 : 0xf0f1ed,
      roughness: 0.36,
    });
    const lidMat = std({
      color: bondall ? 0x750d15 : 0x062c68,
      roughness: 0.27,
    });
    const rimMat = std({
      color: bondall ? 0xd8ddd7 : 0xd9dcd8,
      roughness: 0.38,
    });
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.61, 1.24, 64),
      bodyMat,
    );
    g.add(body);
    label.roughness = 0.52;
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.685, 0.622, 0.87, 64, 1, true),
      label,
    );
    sleeve.position.y = -0.085;
    g.add(sleeve);
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.755, 0.745, 0.13, 64),
      lidMat,
    );
    lid.position.y = 0.675;
    g.add(lid);
    for (const [radius, tube, y, material] of [
      [0.73, 0.026, 0.59, rimMat],
      [0.72, 0.018, 0.735, lidMat],
      [0.615, 0.018, -0.615, rimMat],
    ] as const) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, tube, 8, 64),
        material,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      g.add(ring);
    }
    const handleMat = std({
      color: 0xb8c0c4,
      roughness: 0.25,
      metalness: 0.78,
    });
    const handle = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.72, 0, 0),
          new THREE.Vector3(-0.8, 0.26, 0),
          new THREE.Vector3(-0.7, 0.51, 0),
          new THREE.Vector3(0, 0.78, 0),
          new THREE.Vector3(0.7, 0.51, 0),
          new THREE.Vector3(0.8, 0.26, 0),
          new THREE.Vector3(0.72, 0, 0),
        ]),
        48,
        0.018,
        8,
        false,
      ),
      handleMat,
    );
    handle.position.y = 0.43;
    handle.rotation.x = -0.18;
    g.add(handle);
    for (const side of [-1, 1]) {
      const pivot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.06, 16),
        rimMat,
      );
      pivot.rotation.z = Math.PI / 2;
      pivot.position.set(side * 0.69, 0.43, 0);
      g.add(pivot);
    }
    return g;
  }

  const loader = new THREE.TextureLoader();
  const shadowTex = ctex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(0,0,0,.75)");
    gr.addColorStop(0.55, "rgba(0,0,0,.35)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
  const redrawLabels: (() => void)[] = [];
  const items: Item[] = PRODUCTS.map((p, i) => {
    const g = new THREE.Group();
    const labels: Mat[] = [];
    const label = (draw: () => THREE.Texture) => {
      const m = std({ map: draw() });
      redrawLabels.push(() => {
        m.map?.dispose();
        m.map = draw();
      });
      labels.push(m);
      return m;
    };
    let yOff = 0;

    if (p.photo) {
      // real photo: a standing card that always faces the camera, unlit so the colours stay true
      const mat = new THREE.MeshBasicMaterial({
        transparent: true,
        alphaTest: 0.08,
        side: THREE.DoubleSide,
        toneMapped: false,
        depthWrite: true,
      });
      labels.push(mat);
      const card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      card.visible = false;
      g.add(card);
      loader.load(p.photo, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        mat.map = tex;
        mat.needsUpdate = true;
        const img = tex.image as HTMLImageElement,
          hgt = 1.75,
          wid = Math.min(1.9, hgt * (img.width / img.height));
        card.scale.set(wid, wid / (img.width / img.height), 1);
        card.position.y = FLOOR + card.scale.y / 2;
        card.visible = true;
        S.kick();
      });
    } else if (p.shape === "kit") {
      const s = sack(label(() => flatLabel(p, p.pack?.sack ?? "")));
      s.position.x = -0.3;
      s.rotation.y = 0.12;
      g.add(s);
      const c = jerrycan(
        label(() => flatLabel(p, p.pack?.can ?? "", true)),
        p.name === "Planiseal 123" ? 0xe3e5df : 0x0b447f,
      );
      c.scale.setScalar(1.08);
      c.position.set(0.6, c.position.y, -0.2);
      c.rotation.y = -0.25;
      g.add(c);
    } else if (p.shape === "sack") {
      g.add(sack(label(() => flatLabel(p, p.pack?.sack ?? ""))));
    } else if (p.shape === "pail") {
      g.add(
        pail(
          label(() => wrapLabel(p, p.pack?.pail)),
          p,
        ),
      );
      yOff = FLOOR + 0.62;
    } else if (p.shape === "jerrycan") {
      const can = jerrycan(
        label(() => flatLabel(p, p.pack?.can ?? "", true)),
        0x697373,
        0x8f121b,
      );
      can.scale.setScalar(1.22);
      g.add(can);
    } else if (p.shape === "roll") {
      const lab = label(() => wrapLabel(p));
      g.add(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.75, 0.75, 0.55, 64, 1, true),
          lab,
        ),
      );
      const face = std({ color: 0xd9dfe3, side: THREE.DoubleSide });
      for (const s of [-1, 1]) {
        const r = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.75, 64), face);
        r.rotation.x = Math.PI / 2;
        r.position.y = s * 0.275;
        g.add(r);
      }
      g.add(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.34, 0.34, 0.56, 48, 1, true),
          std({ color: 0xb08d5b, side: THREE.DoubleSide }),
        ),
      );
      yOff = FLOOR + 0.275;
    } else {
      const lab = label(() => wrapLabel(p, p.pack?.bottle));
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 1.15, 64, 1, true),
        lab,
      );
      body.position.y = -0.1;
      g.add(body);
      const bot = new THREE.Mesh(
        new THREE.CircleGeometry(0.5, 48),
        std({ color: 0xd0d6da }),
      );
      bot.rotation.x = Math.PI / 2;
      bot.position.y = -0.675;
      g.add(bot);
      const sh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.5, 0.32, 48),
        std({ color: 0xe9ecee }),
      );
      sh.position.y = 0.63;
      g.add(sh);
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.22, 0.14, 32),
        std({ color: 0xe9ecee }),
      );
      neck.position.y = 0.86;
      g.add(neck);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.2, 32),
        std({ color: 0x0b5fb4 }),
      );
      cap.position.y = 1.0;
      g.add(cap);
      yOff = FLOOR + 0.675;
    }
    // model front = local -z; rotated so it faces outward from the ring
    const a = i * STEP;
    g.position.set(R * Math.sin(a), yOff, R * Math.cos(a));
    g.rotation.y = a + Math.PI;
    g.userData.i = i;
    ring.add(g);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.1),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(R * Math.sin(a), FLOOR + 0.012, R * Math.cos(a));
    shadow.rotation.z = -a;
    ring.add(shadow);
    return { g, labels, a, yOff, k: 0, photo: !!p.photo, shadow };
  });

  let ringRot = 0,
    target = 0,
    dragging = false;
  hooks.pailGoTo = (i) => {
    let t = -i * STEP;
    while (t - target > Math.PI) t -= Math.PI * 2;
    while (t - target < -Math.PI) t += Math.PI * 2;
    target = t;
    S.kick();
  };
  S.fit = (a) => {
    const k = Math.max(1, 1.1 / a);
    S.camera.position.set(0, 2.3 * k, R + 6.6 * k);
    S.camera.lookAt(0, -0.12, R - 1.8);
    fog.near = 6.6 * k + 0.5;
    fog.far = fog.near + R * 2.4;
  };
  S.frame = (dt) => {
    if (!dragging) ringRot = lerp(ringRot, target, Math.min(1, dt * 5));
    ring.rotation.y = ringRot;
    items.forEach((it, i) => {
      const on = i === state.pSel;
      it.k = lerp(it.k, on ? 1 : 0, Math.min(1, dt * 6));
      it.g.scale.setScalar(0.86 + it.k * 0.26);
      it.g.position.y = it.yOff + it.k * (0.15 + Math.sin(S.time * 1.6) * 0.06);
      // photo always faces the camera (cancel shelf rotation); 3D model still sways gently when selected
      it.g.rotation.y = it.photo
        ? -ringRot + (on ? Math.sin(S.time * 0.8) * 0.06 : 0)
        : it.a + Math.PI + (on ? Math.sin(S.time * 0.8) * 0.35 : 0);
      const c = 0.42 + it.k * 0.58;
      it.labels.forEach((m) => m.color.setRGB(c, c, c));
      const lift = it.g.position.y - it.yOff;
      it.shadow.scale.setScalar((0.86 + it.k * 0.26) * (1 - lift * 0.6));
      (it.shadow.material as THREE.MeshBasicMaterial).opacity =
        0.9 - lift * 1.5;
    });
  };
  S.onDrag = (dx) => {
    dragging = true;
    ringRot += dx * 0.006;
  };
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  S.onDragEnd = (moved, e) => {
    dragging = false;
    if (moved > 5) {
      const i = Math.round(-ringRot / STEP);
      target = ringRot;
      selectProduct(((i % N) + N) % N);
      return;
    }
    const r = el.getBoundingClientRect();
    ndc.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    );
    ray.setFromCamera(ndc, S.camera);
    const hit = ray.intersectObjects(ring.children, true)[0];
    if (hit) {
      let o: THREE.Object3D | null = hit.object;
      while (o && o.userData.i == null) o = o.parent;
      if (o) selectProduct(o.userData.i);
    }
  };
  S.start();
  hooks.pailGoTo(state.pSel);
  // Redraw only if the labels were drawn before the webfonts finished loading.
  if (document.fonts?.status === "loading") {
    document.fonts.ready.then(() => {
      for (const redraw of redrawLabels) redraw();
      S.kick();
    });
  }
}
