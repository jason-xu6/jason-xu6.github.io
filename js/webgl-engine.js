/**
 * XG LABS v2.0 // Zero-Dependency Hardware-Accelerated WebGL 1 + GLSL Shader Engine
 * Dual-canvas architecture:
 *   1. #cadWebGL : Real Z-buffered WebGL with Blinn-Phong metallic shading,
 *                  Fresnel rim glow, animated optical laser scan plane,
 *                  CAD wireframe pass, 3D gyroscopic calibration rings, and
 *                  orbiting spatial point cloud.
 *   2. #cadHud   : HiDPI 2D vector overlay for razor-sharp CAD callout leaders,
 *                  dashed explode axes, and rotating XYZ orientation triad.
 */
(function (global) {
  "use strict";

  const THEMES = {
    dark: {
      bgClear: [0, 0, 0, 0],
      metalOuter: [0.49, 0.56, 0.67],
      metalMid: [0.34, 0.40, 0.50],
      metalDark: [0.20, 0.24, 0.31],
      accent: [1.0, 0.31, 0.0],      // Signal Orange #FF4D00
      cad: [0.0, 0.85, 1.0],         // Optical Cyan #00D4FF
      edgeBase: [0.08, 0.86, 1.0],
      ringColor: [0.0, 0.80, 1.0],
      ringWarn: [1.0, 0.34, 0.05],
      pointColor: [0.42, 0.88, 1.0],
      fogColor: [0.02, 0.027, 0.043],
      hudBg: "rgba(9, 13, 21, 0.88)",
      hudBorder: "rgba(0, 212, 255, 0.65)",
      hudBorderActive: "#FF4D00",
      hudInk: "#F4F7FB",
      hudMuted: "rgba(180, 198, 224, 0.75)",
      explodeLine: "rgba(255, 77, 0, 0.65)",
      triadZ: "#F4F7FB"
    },
    light: {
      bgClear: [0, 0, 0, 0],
      metalOuter: [0.68, 0.71, 0.76],
      metalMid: [0.46, 0.50, 0.57],
      metalDark: [0.20, 0.23, 0.28],
      accent: [1.0, 0.28, 0.0],
      cad: [0.0, 0.38, 0.98],
      edgeBase: [0.07, 0.10, 0.16],
      ringColor: [0.0, 0.38, 0.98],
      ringWarn: [1.0, 0.28, 0.0],
      pointColor: [0.08, 0.36, 0.78],
      fogColor: [0.94, 0.945, 0.925],
      hudBg: "rgba(255, 255, 255, 0.92)",
      hudBorder: "#111214",
      hudBorderActive: "#FF4800",
      hudInk: "#111214",
      hudMuted: "#555860",
      explodeLine: "rgba(255, 72, 0, 0.65)",
      triadZ: "#111214"
    }
  };

  /* ================= Matrix Math (Column-Major for GLSL) ================= */
  function mat4Identity() {
    return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  }
  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0
    ]);
  }
  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return out;
  }
  function mat4RotateX(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]);
  }
  function mat4RotateY(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]);
  }
  function mat4Translate(x, y, z) {
    return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]);
  }
  function mat3FromMat4(m) {
    return new Float32Array([m[0],m[1],m[2], m[4],m[5],m[6], m[8],m[9],m[10]]);
  }
  function transformPt(m, p) {
    const x = p[0], y = p[1], z = p[2];
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    return [
      m[0] * x + m[4] * y + m[8] * z + m[12],
      m[1] * x + m[5] * y + m[9] * z + m[13],
      m[2] * x + m[6] * y + m[10] * z + m[14],
      w
    ];
  }

  /* ================= GLSL ES 1.00 Shaders ================= */
  const SOLID_VS = `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    uniform mat4 uProj;
    uniform mat4 uModel;
    uniform mat3 uNormalMat;
    uniform float uOffsetX;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vViewPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vViewPos = wp.xyz;
      vNormal = normalize(uNormalMat * aNormal);
      vec4 clip = uProj * wp;
      clip.x += uOffsetX * clip.w;
      gl_Position = clip;
    }
  `;

  const SOLID_FS = `
    precision mediump float;
    uniform vec3 uBaseColor;
    uniform vec3 uAccentColor;
    uniform vec3 uScanColor;
    uniform vec3 uFogColor;
    uniform float uAlpha;
    uniform float uMode;      // 0 = metal, 1 = holo cad, 2 = x-ray
    uniform float uSelected;
    uniform float uIsCore;
    uniform float uIsDark;
    uniform float uScanY;
    uniform vec3 uCamPos;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vViewPos;

    void main() {
      vec3 N = normalize(vNormal);
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(uCamPos - vWorldPos);

      float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
      float fresnel = pow(1.0 - ndotv, 2.6);

      // Studio 3-point lighting (key, cyan rim, cool fill)
      vec3 L1 = normalize(vec3(0.55, 0.78, 0.65));
      vec3 L2 = normalize(vec3(-0.75, 0.35, -0.55));
      vec3 L3 = normalize(vec3(0.15, -0.8, 0.45));
      vec3 H1 = normalize(L1 + V);
      vec3 H2 = normalize(L2 + V);

      float diff1 = max(dot(N, L1), 0.0);
      float diff2 = max(dot(N, L2), 0.0);
      float diff3 = max(dot(N, L3), 0.0);
      float spec1 = pow(max(dot(N, H1), 0.0), 42.0);
      float spec2 = pow(max(dot(N, H2), 0.0), 24.0);

      // Continuous horizontal optical laser scan beam
      float scanDist = abs(vWorldPos.y - uScanY);
      float scanBand = smoothstep(0.18, 0.0, scanDist);
      float scanLine = smoothstep(0.032, 0.0, scanDist);

      vec3 col;
      float alpha = uAlpha;

      if (uMode > 0.5 && uMode < 1.5) {
        // HOLO CAD mode: crisp transparent cyan blueprint fill
        vec3 holo = mix(uScanColor, uAccentColor, uSelected * 0.8 + uIsCore * 0.45);
        col = holo * (0.28 + fresnel * 1.1 + scanBand * 0.85);
        alpha = clamp(0.09 + fresnel * 0.32 + scanLine * 0.35 + uSelected * 0.14, 0.0, 0.72);
      } else if (uMode > 1.5) {
        // X-RAY mode: ghosted Fresnel shells, vivid solid cores
        if (uIsCore > 0.5 || uSelected > 0.5) {
          float amb = uIsDark > 0.5 ? 0.30 : 0.42;
          col = uBaseColor * (amb + diff1 * 0.78 + diff2 * 0.32);
          col += vec3(1.0) * spec1 * 0.65;
          col += mix(uScanColor, uAccentColor, uSelected * 0.85) * fresnel * 0.55;
          col += uScanColor * (scanBand * 0.35 + scanLine * 0.5);
          alpha = 0.94;
        } else {
          vec3 rimTint = uIsDark > 0.5 ? uScanColor : uBaseColor * 0.6;
          col = mix(uBaseColor * 0.35, rimTint, fresnel * 0.9 + 0.15) + uScanColor * scanLine * 0.6;
          alpha = clamp(0.08 + fresnel * 0.44 + scanLine * 0.25, 0.06, 0.65);
        }
      } else {
        // METAL mode: anodized brushed titanium + vivid signal orange core
        float amb = uIsDark > 0.5 ? 0.28 : 0.44;
        vec3 rimTint = uIsCore > 0.5 ? uAccentColor : uScanColor;
        col = uBaseColor * (amb + diff1 * 0.72 + diff3 * 0.18);
        col += mix(uBaseColor, rimTint, 0.58) * diff2 * 0.38;
        col += mix(vec3(0.92, 0.96, 1.0), uBaseColor, 0.35) * spec1 * (uIsDark > 0.5 ? 0.82 : 0.45);
        col += uScanColor * spec2 * (uIsDark > 0.5 ? 0.35 : 0.14);
        col += rimTint * fresnel * (uIsDark > 0.5 ? 0.48 : 0.2);
        // Subtle laser scan sweep
        col += uScanColor * (scanBand * (uIsDark > 0.5 ? 0.24 : 0.09) + scanLine * (uIsDark > 0.5 ? 0.72 : 0.28));
        // Selection lift
        if (uSelected > 0.5) {
          col = mix(col, uAccentColor, 0.24 + fresnel * 0.25);
        }
      }

      // Gentle depth atmospheric blend on dark mode
      float dist = length(uCamPos - vWorldPos);
      float fog = clamp((dist - 10.0) / 14.0, 0.0, 0.35) * uIsDark;
      col = mix(col, uFogColor, fog);

      gl_FragColor = vec4(col, alpha);
    }
  `;

  const LINE_VS = `
    attribute vec3 aPos;
    uniform mat4 uProj;
    uniform mat4 uModel;
    uniform float uOffsetX;
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vec4 clip = uProj * wp;
      clip.x += uOffsetX * clip.w;
      gl_Position = clip;
    }
  `;

  const LINE_FS = `
    precision mediump float;
    uniform vec3 uColor;
    uniform vec3 uScanColor;
    uniform float uAlpha;
    uniform float uScanY;
    uniform float uScanBoost;
    varying vec3 vWorldPos;
    void main() {
      float scan = smoothstep(0.32, 0.0, abs(vWorldPos.y - uScanY)) * uScanBoost;
      vec3 col = mix(uColor, uScanColor, clamp(scan, 0.0, 0.9));
      gl_FragColor = vec4(col, clamp(uAlpha + scan * 0.42, 0.0, 1.0));
    }
  `;

  const POINT_VS = `
    attribute vec3 aPos;
    attribute float aSize;
    uniform mat4 uProj;
    uniform mat4 uModel;
    uniform float uOffsetX;
    uniform float uDpr;
    varying float vDepth;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vec4 clip = uProj * wp;
      clip.x += uOffsetX * clip.w;
      gl_Position = clip;
      vDepth = clip.w;
      gl_PointSize = clamp((aSize * uDpr * 14.0) / max(1.5, clip.w), 1.5, 6.0);
    }
  `;

  const POINT_FS = `
    precision mediump float;
    uniform vec3 uColor;
    uniform float uAlpha;
    varying float vDepth;
    void main() {
      vec2 c = gl_PointCoord - vec2(0.5);
      float r = length(c);
      if (r > 0.5) discard;
      float soft = smoothstep(0.5, 0.05, r);
      float depthFade = clamp(1.25 - vDepth / 18.0, 0.2, 1.0);
      gl_FragColor = vec4(uColor, soft * uAlpha * depthFade);
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error("GLSL compile error: " + log);
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(p);
      gl.deleteProgram(p);
      throw new Error("GLSL link error: " + log);
    }
    return p;
  }

  /* ================= High-Subdivision Smooth Geometry Builders ================= */
  function createMeshAcc() {
    return { pos: [], norm: [], edges: [] };
  }
  function pushTri(acc, a, b, c, na, nb, nc) {
    if (!na) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      na = nb = nc = [nx / len, ny / len, nz / len];
    }
    acc.pos.push(a[0],a[1],a[2], b[0],b[1],b[2], c[0],c[1],c[2]);
    acc.norm.push(na[0],na[1],na[2], nb[0],nb[1],nb[2], nc[0],nc[1],nc[2]);
  }
  function pushQuadSmooth(acc, a, b, c, d, na, nb, nc, nd) {
    pushTri(acc, a, b, c, na, nb, nc);
    pushTri(acc, a, c, d, na, nc, nd);
  }
  function pushEdge(acc, a, b) {
    acc.edges.push(a[0],a[1],a[2], b[0],b[1],b[2]);
  }

  function buildHollowCylinderSmooth(rOut, rIn, h, segs, startA, arcA, yOff) {
    const acc = createMeshAcc();
    const yc = yOff || 0, y0 = yc - h / 2, y1 = yc + h / 2;
    const isFull = arcA >= Math.PI * 2 - 0.001;
    for (let i = 0; i < segs; i++) {
      const a0 = startA + (i / segs) * arcA;
      const a1 = startA + ((i + 1) / segs) * arcA;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const n0 = [c0, 0, s0], n1 = [c1, 0, s1];
      const ni0 = [-c0, 0, -s0], ni1 = [-c1, 0, -s1];

      const ob0 = [rOut * c0, y0, rOut * s0], ob1 = [rOut * c1, y0, rOut * s1];
      const ot0 = [rOut * c0, y1, rOut * s0], ot1 = [rOut * c1, y1, rOut * s1];

      // Smooth outer wall
      pushQuadSmooth(acc, ob0, ob1, ot1, ot0, n0, n1, n1, n0);
      // Outer rim edges only (no cluttered vertical slats!)
      pushEdge(acc, ot0, ot1);
      pushEdge(acc, ob0, ob1);

      if (rIn > 0.001) {
        const ib0 = [rIn * c0, y0, rIn * s0], ib1 = [rIn * c1, y0, rIn * s1];
        const it0 = [rIn * c0, y1, rIn * s0], it1 = [rIn * c1, y1, rIn * s1];
        pushQuadSmooth(acc, ib1, ib0, it0, it1, ni1, ni0, ni0, ni1);
        pushQuadSmooth(acc, ot0, ot1, it1, it0, [0,1,0], [0,1,0], [0,1,0], [0,1,0]);
        pushQuadSmooth(acc, ib0, ib1, ob1, ob0, [0,-1,0], [0,-1,0], [0,-1,0], [0,-1,0]);
        pushEdge(acc, it0, it1);
        pushEdge(acc, ib0, ib1);
      } else {
        pushTri(acc, [0, y1, 0], ot1, ot0, [0,1,0], [0,1,0], [0,1,0]);
        pushTri(acc, [0, y0, 0], ob0, ob1, [0,-1,0], [0,-1,0], [0,-1,0]);
      }
      if (i % Math.max(1, Math.floor(segs / 8)) === 0) {
        pushEdge(acc, ob0, ot0);
      }
    }
    if (!isFull && rIn > 0.001) {
      for (const a of [startA, startA + arcA]) {
        const c = Math.cos(a), s = Math.sin(a);
        const p1 = [rIn * c, y0, rIn * s], p2 = [rOut * c, y0, rOut * s];
        const p3 = [rOut * c, y1, rOut * s], p4 = [rIn * c, y1, rIn * s];
        if (a === startA) pushQuadSmooth(acc, p1, p2, p3, p4);
        else pushQuadSmooth(acc, p2, p1, p4, p3);
        pushEdge(acc, p1, p2); pushEdge(acc, p2, p3); pushEdge(acc, p3, p4); pushEdge(acc, p4, p1);
      }
    }
    return acc;
  }

  function buildLatheCutaway(profile, segs, startA, arcA) {
    // profile: array of [r, y] closed loop points going counter-clockwise in RY plane
    const acc = createMeshAcc();
    const isFull = arcA >= Math.PI * 2 - 0.001;
    const plen = profile.length;
    for (let j = 0; j < plen; j++) {
      const [r0, y0] = profile[j];
      const [r1, y1] = profile[(j + 1) % plen];
      const dr = r1 - r0, dy = y1 - y0;
      const len = Math.hypot(dr, dy) || 1;
      // Outward 2D profile normal (right-hand normal of tangent (dr, dy))
      const nr = dy / len, ny = -dr / len;
      for (let i = 0; i < segs; i++) {
        const a0 = startA + (i / segs) * arcA;
        const a1 = startA + ((i + 1) / segs) * arcA;
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const p00 = [r0 * c0, y0, r0 * s0];
        const p10 = [r0 * c1, y0, r0 * s1];
        const p11 = [r1 * c1, y1, r1 * s1];
        const p01 = [r1 * c0, y1, r1 * s0];
        const n0 = [nr * c0, ny, nr * s0];
        const n1 = [nr * c1, ny, nr * s1];
        pushQuadSmooth(acc, p00, p10, p11, p01, n0, n1, n1, n0);
        if (j % 2 === 0) pushEdge(acc, p00, p10);
      }
    }
    if (!isFull) {
      // Fan cap at cut ends around centroid
      let cr = 0, cy = 0;
      for (const [r, y] of profile) { cr += r; cy += y; }
      cr /= plen; cy /= plen;
      for (const a of [startA, startA + arcA]) {
        const c = Math.cos(a), s = Math.sin(a);
        const center = [cr * c, cy, cr * s];
        for (let j = 0; j < plen; j++) {
          const [r0, y0] = profile[j];
          const [r1, y1] = profile[(j + 1) % plen];
          const pa = [r0 * c, y0, r0 * s];
          const pb = [r1 * c, y1, r1 * s];
          if (a === startA) pushTri(acc, center, pa, pb);
          else pushTri(acc, center, pb, pa);
          pushEdge(acc, pa, pb);
        }
      }
    }
    return acc;
  }

  function buildGearSmooth(teeth, rOut, rRoot, rHole, h) {
    const acc = createMeshAcc();
    const y0 = -h / 2, y1 = h / 2;
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      const p0 = a, p1 = a + step * 0.14, p2 = a + step * 0.44, p3 = a + step * 0.58, p4 = a + step;
      const pts = [
        [rRoot * Math.cos(p0), rRoot * Math.sin(p0)],
        [rOut * Math.cos(p1), rOut * Math.sin(p1)],
        [rOut * Math.cos(p2), rOut * Math.sin(p2)],
        [rRoot * Math.cos(p3), rRoot * Math.sin(p3)],
        [rRoot * Math.cos(p4), rRoot * Math.sin(p4)]
      ];
      for (let k = 0; k < 4; k++) {
        const [x0, z0] = pts[k], [x1, z1] = pts[k + 1];
        pushQuadSmooth(acc, [x0,y0,z0], [x1,y0,z1], [x1,y1,z1], [x0,y1,z0]);
        pushEdge(acc, [x0,y1,z0], [x1,y1,z1]);
        pushEdge(acc, [x0,y0,z0], [x1,y0,z1]);
        if (k === 1 || k === 2) pushEdge(acc, [x0,y0,z0], [x0,y1,z0]);
      }
      // Tooth top/bottom caps
      const q0 = [rRoot*Math.cos(p0), y1, rRoot*Math.sin(p0)];
      const q1 = [rOut*Math.cos(p1), y1, rOut*Math.sin(p1)];
      const q2 = [rOut*Math.cos(p2), y1, rOut*Math.sin(p2)];
      const q3 = [rRoot*Math.cos(p3), y1, rRoot*Math.sin(p3)];
      pushQuadSmooth(acc, q0, q1, q2, q3, [0,1,0], [0,1,0], [0,1,0], [0,1,0]);
      pushQuadSmooth(acc,
        [q3[0], y0, q3[2]], [q2[0], y0, q2[2]], [q1[0], y0, q1[2]], [q0[0], y0, q0[2]],
        [0,-1,0], [0,-1,0], [0,-1,0], [0,-1,0]
      );
      // Web ring
      const cA = Math.cos(p0), sA = Math.sin(p0), cB = Math.cos(p4), sB = Math.sin(p4);
      const h0t = [rHole*cA, y1, rHole*sA], h1t = [rHole*cB, y1, rHole*sB];
      const r0t = [rRoot*cA, y1, rRoot*sA], r1t = [rRoot*cB, y1, rRoot*sB];
      pushQuadSmooth(acc, h0t, r0t, r1t, h1t, [0,1,0], [0,1,0], [0,1,0], [0,1,0]);
      pushQuadSmooth(acc, [h1t[0],y0,h1t[2]], [r1t[0],y0,r1t[2]], [r0t[0],y0,r0t[2]], [h0t[0],y0,h0t[2]], [0,-1,0],[0,-1,0],[0,-1,0],[0,-1,0]);
      pushEdge(acc, h0t, h1t);
      if (rHole > 0.01) {
        const n0 = [-cA, 0, -sA], n1 = [-cB, 0, -sB];
        pushQuadSmooth(acc, [h1t[0],y0,h1t[2]], [h0t[0],y0,h0t[2]], h0t, h1t, n1, n0, n0, n1);
        pushEdge(acc, [h0t[0],y0,h0t[2]], [h1t[0],y0,h1t[2]]);
      }
    }
    return acc;
  }

  function buildConeSmooth(rBot, rTop, h, segs, yOff) {
    const acc = createMeshAcc();
    const y0 = yOff - h / 2, y1 = yOff + h / 2;
    const slope = (rBot - rTop) / h;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const len = Math.hypot(1, slope) || 1;
      const n0 = [c0 / len, slope / len, s0 / len], n1 = [c1 / len, slope / len, s1 / len];
      const b0 = [rBot * c0, y0, rBot * s0], b1 = [rBot * c1, y0, rBot * s1];
      const t0 = [rTop * c0, y1, rTop * s0], t1 = [rTop * c1, y1, rTop * s1];
      pushQuadSmooth(acc, b0, b1, t1, t0, n0, n1, n1, n0);
      pushTri(acc, [0, y0, 0], b0, b1, [0,-1,0], [0,-1,0], [0,-1,0]);
      if (rTop > 0.01) {
        pushTri(acc, [0, y1, 0], t1, t0, [0,1,0], [0,1,0], [0,1,0]);
        pushEdge(acc, t0, t1);
      }
      pushEdge(acc, b0, b1);
      if (i % Math.max(1, Math.floor(segs / 10)) === 0) pushEdge(acc, b0, t0);
    }
    return acc;
  }

  function buildBox(w, h, d, offset) {
    const acc = createMeshAcc();
    const ox = offset ? offset[0] : 0, oy = offset ? offset[1] : 0, oz = offset ? offset[2] : 0;
    const hw = w/2, hh = h/2, hd = d/2;
    const v = [
      [ox-hw,oy-hh,oz-hd],[ox+hw,oy-hh,oz-hd],[ox+hw,oy+hh,oz-hd],[ox-hw,oy+hh,oz-hd],
      [ox-hw,oy-hh,oz+hd],[ox+hw,oy-hh,oz+hd],[ox+hw,oy+hh,oz+hd],[ox-hw,oy+hh,oz+hd]
    ];
    pushQuadSmooth(acc, v[4], v[5], v[6], v[7]);
    pushQuadSmooth(acc, v[1], v[0], v[3], v[2]);
    pushQuadSmooth(acc, v[0], v[4], v[7], v[3]);
    pushQuadSmooth(acc, v[5], v[1], v[2], v[6]);
    pushQuadSmooth(acc, v[3], v[7], v[6], v[2]);
    pushQuadSmooth(acc, v[0], v[1], v[5], v[4]);
    const e = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    for (const [i, j] of e) pushEdge(acc, v[i], v[j]);
    return acc;
  }

  function buildPlaneGrid(w, d, divs, tiltX, yOff) {
    const acc = createMeshAcc();
    const c = Math.cos(tiltX), s = Math.sin(tiltX);
    const xf = (x, z) => [x, yOff - z * s, z * c];
    const n = [0, c, s];
    for (let ix = 0; ix < divs; ix++) {
      for (let iz = 0; iz < divs; iz++) {
        const x0 = -w/2 + (ix/divs)*w, x1 = -w/2 + ((ix+1)/divs)*w;
        const z0 = -d/2 + (iz/divs)*d, z1 = -d/2 + ((iz+1)/divs)*d;
        const p0 = xf(x0,z0), p1 = xf(x1,z0), p2 = xf(x1,z1), p3 = xf(x0,z1);
        pushQuadSmooth(acc, p0, p1, p2, p3, n, n, n, n);
        pushEdge(acc, p0, p1); pushEdge(acc, p1, p2); pushEdge(acc, p2, p3); pushEdge(acc, p3, p0);
      }
    }
    return acc;
  }

  function buildTorusEllipse(rx, rz, tube, segs, rSegs, tiltX, yOff) {
    const acc = createMeshAcc();
    const cT = Math.cos(tiltX), sT = Math.sin(tiltX);
    const xf = (x, y, z) => [x, yOff + y * cT - z * sT, y * sT + z * cT];
    const xfN = (x, y, z) => [x, y * cT - z * sT, y * sT + z * cT];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      for (let j = 0; j < rSegs; j++) {
        const b0 = (j / rSegs) * Math.PI * 2, b1 = ((j + 1) / rSegs) * Math.PI * 2;
        const pt = (a, b) => {
          const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
          const x = (rx + tube * cb) * ca, z = (rz + tube * cb) * sa, y = tube * sb;
          return { p: xf(x, y, z), n: xfN(cb * ca, sb, cb * sa) };
        };
        const p00 = pt(a0, b0), p10 = pt(a1, b0), p11 = pt(a1, b1), p01 = pt(a0, b1);
        pushQuadSmooth(acc, p00.p, p10.p, p11.p, p01.p, p00.n, p10.n, p11.n, p01.n);
        if (j === 0 || j === Math.floor(rSegs / 2)) pushEdge(acc, p00.p, p10.p);
      }
    }
    return acc;
  }

  function mergeAcc(list) {
    const out = createMeshAcc();
    for (const a of list) {
      for (let i = 0; i < a.pos.length; i++) out.pos.push(a.pos[i]);
      for (let i = 0; i < a.norm.length; i++) out.norm.push(a.norm[i]);
      for (let i = 0; i < a.edges.length; i++) out.edges.push(a.edges[i]);
    }
    return out;
  }

  function uploadPart(gl, spec) {
    const m = spec.mesh;
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.pos), gl.STATIC_DRAW);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.norm), gl.STATIC_DRAW);

    const edgeBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, edgeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.edges), gl.STATIC_DRAW);

    return {
      id: spec.id,
      label: spec.label,
      role: spec.role,
      isCore: !!spec.isCore,
      baseOffset: spec.baseOffset || [0, 0, 0],
      explodeVec: spec.explodeVec || [0, 0, 0],
      calloutAnchor: spec.calloutAnchor || [0, 0, 0],
      hitRadius: spec.hitRadius || 0.75,
      spinSpeed: spec.spinSpeed || 0,
      posBuf,
      normBuf,
      edgeBuf,
      vertCount: m.pos.length / 3,
      edgeCount: m.edges.length / 3
    };
  }

  function disposeAssembly(gl, asm) {
    if (!asm) return;
    for (const p of asm.parts) {
      gl.deleteBuffer(p.posBuf);
      gl.deleteBuffer(p.normBuf);
      gl.deleteBuffer(p.edgeBuf);
    }
  }

  /* ================= 4 High-Detail Smooth Assemblies ================= */
  function createAssembly(gl, id) {
    if (id === "lab-01") {
      const planetR = 1.08;
      const angles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
      const shroudProf = [
        [1.72, -0.44], [2.16, -0.44], [2.22, -0.34], [2.22, 0.34],
        [2.16, 0.44], [1.72, 0.44], [1.72, 0.24], [1.96, 0.24],
        [1.96, -0.24], [1.72, -0.24]
      ];
      const specs = [
        { id: "P-01", label: "P-01 // 外齿圈壳体", role: "outer", isCore: false, baseOffset: [0,0,0], explodeVec: [0,-1.05,0], calloutAnchor: [Math.cos(0.42)*2.0, 0.4, Math.sin(0.42)*2.0], hitRadius: 1.15, mesh: buildLatheCutaway(shroudProf, 36, 0.42, Math.PI * 1.54) },
        { id: "P-02", label: "P-02 // 太阳涡轮核心", role: "accent", isCore: true, baseOffset: [0,0,0], explodeVec: [0,0.88,0], calloutAnchor: [0.45, 0.25, 0.35], hitRadius: 0.72, spinSpeed: 0.9, mesh: mergeAcc([buildGearSmooth(14, 0.65, 0.49, 0.23, 0.76), buildHollowCylinderSmooth(0.36, 0.22, 0.94, 24, 0, Math.PI*2, 0)]) },
        { id: "P-03", label: "P-03 // 行星轮 A", role: "mid", isCore: false, baseOffset: [Math.cos(angles[0])*planetR, 0, Math.sin(angles[0])*planetR], explodeVec: [Math.cos(angles[0])*1.05, 0.14, Math.sin(angles[0])*1.05], hitRadius: 0.56, spinSpeed: -1.1, mesh: buildGearSmooth(10, 0.52, 0.38, 0.15, 0.64) },
        { id: "P-04", label: "P-04 // 行星轮 B", role: "mid", isCore: false, baseOffset: [Math.cos(angles[1])*planetR, 0, Math.sin(angles[1])*planetR], explodeVec: [Math.cos(angles[1])*1.05, 0.14, Math.sin(angles[1])*1.05], hitRadius: 0.56, spinSpeed: -1.1, mesh: buildGearSmooth(10, 0.52, 0.38, 0.15, 0.64) },
        { id: "P-05", label: "P-05 // 行星轮 C", role: "mid", isCore: false, baseOffset: [Math.cos(angles[2])*planetR, 0, Math.sin(angles[2])*planetR], explodeVec: [Math.cos(angles[2])*1.05, 0.14, Math.sin(angles[2])*1.05], hitRadius: 0.56, spinSpeed: -1.1, mesh: buildGearSmooth(10, 0.52, 0.38, 0.15, 0.64) },
        { id: "P-06", label: "P-06 // 行星架总成", role: "cad", isCore: true, baseOffset: [0,-0.58,0], explodeVec: [0,-1.95,0], calloutAnchor: [1.18, 0.08, 0.58], hitRadius: 0.9, mesh: mergeAcc([buildHollowCylinderSmooth(1.42, 0.32, 0.18, 36, 0, Math.PI*2, 0)].concat(angles.map(a => buildBox(0.16, 0.92, 0.16, [Math.cos(a)*planetR, 0.46, Math.sin(a)*planetR])))) },
        { id: "P-07", label: "P-07 // 高速输入主轴", role: "dark", isCore: true, baseOffset: [0,0.32,0], explodeVec: [0,2.15,0], calloutAnchor: [0.22, 0.52, 0.12], hitRadius: 0.48, mesh: mergeAcc([buildHollowCylinderSmooth(0.24, 0, 2.05, 24, 0, Math.PI*2, 0), buildHollowCylinderSmooth(0.32, 0.24, 0.34, 24, 0, Math.PI*2, 0.55)]) },
        { id: "P-08", label: "P-08 // 精密端盖法兰", role: "outer", isCore: false, baseOffset: [0,0.58,0], explodeVec: [0,1.52,0], calloutAnchor: [Math.cos(0.42)*1.65, 0.08, Math.sin(0.42)*1.65], hitRadius: 1.0, mesh: buildHollowCylinderSmooth(2.14, 0.46, 0.16, 36, 0.42, Math.PI * 1.54, 0) }
      ];
      return { parts: specs.map(s => uploadPart(gl, s)), defaultRotX: 0.48, defaultRotY: -0.58, camDist: 8.6 };
    }

    if (id === "lab-02") {
      const start = 0.65, arc = Math.PI * 1.44;
      const vesselOut = [[1.28,-1.35],[1.42,-1.35],[1.48,-1.15],[1.48,1.15],[1.32,1.25],[1.24,1.25],[1.32,1.08],[1.32,-1.18],[1.28,-1.18]];
      const specs = [
        { id: "P-01", label: "P-01 // 304 外壳体", role: "outer", isCore: false, baseOffset: [0,-0.15,0], explodeVec: [-1.45,-0.1,0], calloutAnchor: [Math.cos(start)*1.4, 0.65, Math.sin(start)*1.4], hitRadius: 1.0, mesh: buildLatheCutaway(vesselOut, 36, start, arc) },
        { id: "P-02", label: "P-02 // 高真空夹层", role: "cad", isCore: true, baseOffset: [0,-0.16,0], explodeVec: [0,-0.15,0], calloutAnchor: [Math.cos(start+0.08)*1.2, 0.35, Math.sin(start+0.08)*1.2], hitRadius: 0.85, mesh: buildHollowCylinderSmooth(1.24, 1.12, 2.24, 36, start+0.08, arc-0.16, 0) },
        { id: "P-03", label: "P-03 // 镀铜辐射层", role: "accent", isCore: true, baseOffset: [0,-0.14,0], explodeVec: [1.05,0.12,0], calloutAnchor: [Math.cos(start+0.12)*1.04, 0.15, Math.sin(start+0.12)*1.04], hitRadius: 0.8, mesh: buildHollowCylinderSmooth(1.07, 0.99, 2.1, 36, start+0.12, arc-0.24, 0) },
        { id: "P-04", label: "P-04 // 316L 内胆", role: "mid", isCore: false, baseOffset: [0,-0.12,0], explodeVec: [1.65,0.3,0.2], calloutAnchor: [Math.cos(start)*0.9, 0.45, Math.sin(start)*0.9], hitRadius: 0.78, mesh: buildHollowCylinderSmooth(0.95, 0.84, 2.02, 36, start, arc, 0) },
        { id: "P-05", label: "P-05 // 硅胶密封圈", role: "dark", isCore: true, baseOffset: [0,1.02,0], explodeVec: [0,1.15,0], calloutAnchor: [0.95, 0, 0], hitRadius: 0.65, mesh: buildHollowCylinderSmooth(1.08, 0.82, 0.2, 36, 0, Math.PI*2, 0) },
        { id: "P-06", label: "P-06 // 绝热螺纹杯盖", role: "outer", isCore: false, baseOffset: [0,1.32,0], explodeVec: [0,1.95,0], calloutAnchor: [0.9, 0.12, 0.3], hitRadius: 0.8, mesh: mergeAcc([buildHollowCylinderSmooth(1.22, 0.62, 0.52, 36, 0, Math.PI*2, 0), buildHollowCylinderSmooth(0.96, 0, 0.22, 32, 0, Math.PI*2, 0.24)]) }
      ];
      return { parts: specs.map(s => uploadPart(gl, s)), defaultRotX: 0.36, defaultRotY: -0.78, camDist: 8.4 };
    }

    if (id === "lab-03") {
      const tilt = 0.42, cutY = 0.12;
      const frame = mergeAcc([
        buildBox(3.2, 0.05, 0.05, [0,-1.35,-1.6]), buildBox(3.2, 0.05, 0.05, [0,-1.35,1.6]),
        buildBox(0.05, 0.05, 3.2, [-1.6,-1.35,0]), buildBox(0.05, 0.05, 3.2, [1.6,-1.35,0]),
        buildBox(0.05, 2.9, 0.05, [-1.6,0.1,-1.6])
      ]);
      const specs = [
        { id: "P-01", label: "P-01 // 空间参考架", role: "outer", isCore: false, baseOffset: [0,0,0], explodeVec: [0,-0.85,0], calloutAnchor: [-1.6, 0.85, -1.6], hitRadius: 0.9, mesh: frame },
        { id: "P-02", label: "P-02 // 上圆锥截体", role: "mid", isCore: false, baseOffset: [0,0,0], explodeVec: [0.42,1.65,-0.32], calloutAnchor: [0.22, 0.82, 0.22], hitRadius: 0.78, mesh: buildConeSmooth(0.86, 0.02, 1.48, 40, 0.88) },
        { id: "P-03", label: "P-03 // 下圆锥基座", role: "mid", isCore: false, baseOffset: [0,0,0], explodeVec: [0,-0.55,0], calloutAnchor: [0.85, -0.6, 0.55], hitRadius: 0.95, mesh: buildConeSmooth(1.56, 0.86, 1.48, 40, -0.6) },
        { id: "P-04", label: "P-04 // 激光斜切平面", role: "accent", isCore: true, baseOffset: [0,0,0], explodeVec: [-1.35,0.52,0.35], calloutAnchor: [0.95, cutY, 0.65], hitRadius: 0.9, mesh: buildPlaneGrid(2.65, 2.45, 5, tilt, cutY) },
        { id: "P-05", label: "P-05 // 截交椭圆轨迹", role: "cad", isCore: true, baseOffset: [0,0,0], explodeVec: [0,0.68,0], calloutAnchor: [0.92, cutY+0.04, 0], hitRadius: 0.72, mesh: buildTorusEllipse(0.88, 1.02, 0.075, 48, 12, tilt, cutY + 0.02) },
        { id: "P-06", label: "P-06 // 中心光学轴芯", role: "dark", isCore: true, baseOffset: [0,0.05,0], explodeVec: [0,-1.25,0], calloutAnchor: [0.06, 0.25, 0], hitRadius: 0.35, mesh: buildHollowCylinderSmooth(0.05, 0, 3.2, 16, 0, Math.PI*2, 0) }
      ];
      return { parts: specs.map(s => uploadPart(gl, s)), defaultRotX: 0.40, defaultRotY: -0.68, camDist: 8.6 };
    }

    // lab-04: Sculpted Curved Anatomical Chamber Cutaway
    const bStart = 0.52, bArc = Math.PI * 1.42;
    const outerBio = [[1.15,-1.2],[1.42,-1.0],[1.65,-0.35],[1.62,0.45],[1.32,1.08],[1.05,1.22],[0.96,1.12],[1.22,0.92],[1.48,0.4],[1.5,-0.3],[1.28,-0.88],[1.05,-1.08]];
    const musBio = [[0.92,-1.05],[1.18,-0.85],[1.38,-0.28],[1.35,0.42],[1.12,0.92],[0.88,1.05],[0.76,0.94],[0.96,0.78],[1.16,0.36],[1.18,-0.22],[1.0,-0.74],[0.8,-0.92]];
    const specs = [
      { id: "P-01", label: "P-01 // 外层纤维包膜", role: "outer", isCore: false, baseOffset: [0,0,0], explodeVec: [-1.55,0.08,0], calloutAnchor: [Math.cos(bStart)*1.55, 0.4, Math.sin(bStart)*1.55], hitRadius: 1.05, mesh: buildLatheCutaway(outerBio, 36, bStart, bArc) },
      { id: "P-02", label: "P-02 // 肌性壁组织层", role: "accent", isCore: true, baseOffset: [0,0,0], explodeVec: [-0.45,0.12,0.68], calloutAnchor: [Math.cos(bStart+0.08)*1.25, 0.2, Math.sin(bStart+0.08)*1.25], hitRadius: 0.92, mesh: buildLatheCutaway(musBio, 36, bStart+0.08, bArc-0.16) },
      { id: "P-03", label: "P-03 // 内衬上皮层", role: "mid", isCore: false, baseOffset: [0,0,0], explodeVec: [1.22,0.1,0.22], calloutAnchor: [Math.cos(bStart+0.16)*0.88, 0.15, Math.sin(bStart+0.16)*0.88], hitRadius: 0.78, mesh: buildHollowCylinderSmooth(0.92, 0.78, 1.82, 34, bStart+0.16, bArc-0.32, 0) },
      { id: "P-04", label: "P-04 // 上瓣膜定位环", role: "dark", isCore: true, baseOffset: [0,1.08,0], explodeVec: [0,1.45,0], calloutAnchor: [0.85, 0, 0], hitRadius: 0.65, mesh: buildHollowCylinderSmooth(1.06, 0.52, 0.24, 34, 0, Math.PI*2, 0) },
      { id: "P-05", label: "P-05 // 下瓣膜定位环", role: "dark", isCore: true, baseOffset: [0,-1.08,0], explodeVec: [0,-1.45,0], calloutAnchor: [0.85, 0, 0], hitRadius: 0.65, mesh: buildHollowCylinderSmooth(1.06, 0.52, 0.24, 34, 0, Math.PI*2, 0) },
      { id: "P-06", label: "P-06 // 中央分隔流道", role: "cad", isCore: true, baseOffset: [0,0,0], explodeVec: [0.82,-0.32,-0.5], calloutAnchor: [0.22, 0.4, 0.2], hitRadius: 0.68, mesh: mergeAcc([buildBox(0.16, 2.18, 1.28, [0,0,0]), buildHollowCylinderSmooth(0.28, 0.14, 2.55, 24, 0, Math.PI*2, 0)]) }
    ];
    return { parts: specs.map(s => uploadPart(gl, s)), defaultRotX: 0.38, defaultRotY: -0.74, camDist: 8.6 };
  }

  function buildCalibrationRings(gl) {
    const verts = [];
    const ring = (r, tiltX, tiltZ, segs, ticks) => {
      const rx = Math.cos(tiltX), sx = Math.sin(tiltX), rz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
      const xf = (x, z) => {
        const y1 = -z * sx, z1 = z * rx;
        return [x * rz - y1 * sz, x * sz + y1 * rz, z1];
      };
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
        if (i % 6 === 5) continue; // dashed precision arc feel
        const p0 = xf(Math.cos(a0) * r, Math.sin(a0) * r);
        const p1 = xf(Math.cos(a1) * r, Math.sin(a1) * r);
        verts.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2]);
        if (ticks && i % 4 === 0) {
          const inner = r - (i % 12 === 0 ? 0.16 : 0.08);
          const q = xf(Math.cos(a0) * inner, Math.sin(a0) * inner);
          verts.push(p0[0], p0[1], p0[2], q[0], q[1], q[2]);
        }
      }
    };
    ring(3.05, 0.0, 0.0, 96, true);
    ring(3.38, 0.55, 0.18, 96, false);
    ring(2.75, -0.45, -0.22, 84, true);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    return { buf, count: verts.length / 3 };
  }

  function buildPointCloud(gl) {
    const pos = [], sizes = [];
    // Deterministic pseudo-random ring/cloud distribution
    let seed = 4219;
    const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 340; i++) {
      const a = rand() * Math.PI * 2;
      const r = 2.6 + rand() * 3.8;
      const y = (rand() - 0.5) * 4.8;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      sizes.push(0.6 + rand() * 1.4);
    }
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    const sizeBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, sizeBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sizes), gl.STATIC_DRAW);
    return { posBuf, sizeBuf, count: pos.length / 3 };
  }

  /* ================= Main Controller ================= */
  class WebGLCADWorkbench {
    constructor(glCanvas, hudCanvas, options) {
      this.glCanvas = glCanvas;
      this.hudCanvas = hudCanvas;
      this.hudCtx = hudCanvas.getContext("2d");
      this.opts = options || {};
      this.theme = this.opts.theme || "dark";
      this.mode = "solid"; // solid (metal) | cad (holo) | xray
      this.autoOrbit = true;
      this.explodeTarget = 0.42;
      this.explodeCurrent = 0.42;
      this.zoom = 1.0;
      this.modelId = this.opts.initialModel || "lab-01";
      this.selectedPartId = "P-02";

      this.rotX = 0.48;
      this.rotY = -0.58;
      this.velX = 0;
      this.velY = 0;
      this.parallaxX = 0;
      this.parallaxY = 0;
      this.dragging = false;
      this.dragMoved = false;
      this.spinAngle = 0;
      this.ringAngle = 0;
      this.scanTime = 0;

      this.width = 1280;
      this.height = 720;
      this.dpr = Math.min(2, global.devicePixelRatio || 1);
      this.ndcOffsetX = 0;
      this.hitCandidates = [];
      this.fpsFrames = 0;
      this.fpsLast = performance.now();
      this.fpsValue = 60;

      const gl = glCanvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "high-performance" }) ||
                 glCanvas.getContext("experimental-webgl", { antialias: true, alpha: true });

      if (!gl) {
        global.__XG_WEBGL_ACTIVE = false;
        this.gl = null;
        this.renderFallback();
        return;
      }

      this.gl = gl;
      try {
        this.solidProg = createProgram(gl, SOLID_VS, SOLID_FS);
        this.lineProg = createProgram(gl, LINE_VS, LINE_FS);
        this.pointProg = createProgram(gl, POINT_VS, POINT_FS);
        this.cacheLocations();
        this.rings = buildCalibrationRings(gl);
        this.points = buildPointCloud(gl);
        this.assembly = createAssembly(gl, this.modelId);
        this.rotX = this.assembly.defaultRotX;
        this.rotY = this.assembly.defaultRotY;
        global.__XG_WEBGL_ACTIVE = true;
      } catch (err) {
        console.error("WebGL initialization failed:", err);
        global.__XG_WEBGL_ACTIVE = false;
        this.gl = null;
        this.renderFallback();
        return;
      }

      this.setupResize();
      this.bindEvents();
      this.start();
    }

    cacheLocations() {
      const gl = this.gl;
      this.sLoc = {
        aPos: gl.getAttribLocation(this.solidProg, "aPos"),
        aNormal: gl.getAttribLocation(this.solidProg, "aNormal"),
        uProj: gl.getUniformLocation(this.solidProg, "uProj"),
        uModel: gl.getUniformLocation(this.solidProg, "uModel"),
        uNormalMat: gl.getUniformLocation(this.solidProg, "uNormalMat"),
        uOffsetX: gl.getUniformLocation(this.solidProg, "uOffsetX"),
        uBaseColor: gl.getUniformLocation(this.solidProg, "uBaseColor"),
        uAccentColor: gl.getUniformLocation(this.solidProg, "uAccentColor"),
        uScanColor: gl.getUniformLocation(this.solidProg, "uScanColor"),
        uFogColor: gl.getUniformLocation(this.solidProg, "uFogColor"),
        uAlpha: gl.getUniformLocation(this.solidProg, "uAlpha"),
        uMode: gl.getUniformLocation(this.solidProg, "uMode"),
        uSelected: gl.getUniformLocation(this.solidProg, "uSelected"),
        uIsCore: gl.getUniformLocation(this.solidProg, "uIsCore"),
        uIsDark: gl.getUniformLocation(this.solidProg, "uIsDark"),
        uScanY: gl.getUniformLocation(this.solidProg, "uScanY"),
        uCamPos: gl.getUniformLocation(this.solidProg, "uCamPos")
      };
      this.lLoc = {
        aPos: gl.getAttribLocation(this.lineProg, "aPos"),
        uProj: gl.getUniformLocation(this.lineProg, "uProj"),
        uModel: gl.getUniformLocation(this.lineProg, "uModel"),
        uOffsetX: gl.getUniformLocation(this.lineProg, "uOffsetX"),
        uColor: gl.getUniformLocation(this.lineProg, "uColor"),
        uScanColor: gl.getUniformLocation(this.lineProg, "uScanColor"),
        uAlpha: gl.getUniformLocation(this.lineProg, "uAlpha"),
        uScanY: gl.getUniformLocation(this.lineProg, "uScanY"),
        uScanBoost: gl.getUniformLocation(this.lineProg, "uScanBoost")
      };
      this.pLoc = {
        aPos: gl.getAttribLocation(this.pointProg, "aPos"),
        aSize: gl.getAttribLocation(this.pointProg, "aSize"),
        uProj: gl.getUniformLocation(this.pointProg, "uProj"),
        uModel: gl.getUniformLocation(this.pointProg, "uModel"),
        uOffsetX: gl.getUniformLocation(this.pointProg, "uOffsetX"),
        uDpr: gl.getUniformLocation(this.pointProg, "uDpr"),
        uColor: gl.getUniformLocation(this.pointProg, "uColor"),
        uAlpha: gl.getUniformLocation(this.pointProg, "uAlpha")
      };
    }

    setupResize() {
      const update = () => {
        const parent = this.glCanvas.parentElement;
        if (!parent) return;
        const rect = parent.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return;
        this.dpr = Math.min(2, global.devicePixelRatio || 1);
        this.width = rect.width;
        this.height = rect.height;
        this.ndcOffsetX = rect.width >= 1024 ? 0.24 : 0.0;

        this.glCanvas.width = Math.round(rect.width * this.dpr);
        this.glCanvas.height = Math.round(rect.height * this.dpr);
        this.glCanvas.style.width = `${rect.width}px`;
        this.glCanvas.style.height = `${rect.height}px`;

        this.hudCanvas.width = Math.round(rect.width * this.dpr);
        this.hudCanvas.height = Math.round(rect.height * this.dpr);
        this.hudCanvas.style.width = `${rect.width}px`;
        this.hudCanvas.style.height = `${rect.height}px`;

        if (this.gl) this.gl.viewport(0, 0, this.glCanvas.width, this.glCanvas.height);
      };
      update();
      if (typeof ResizeObserver !== "undefined" && this.glCanvas.parentElement) {
        this._ro = new ResizeObserver(update);
        this._ro.observe(this.glCanvas.parentElement);
      } else {
        global.addEventListener("resize", update);
      }
    }

    bindEvents() {
      const host = this.glCanvas;
      const getXY = (e) => {
        const r = host.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
      };
      host.addEventListener("pointerdown", (e) => {
        this.dragging = true; this.dragMoved = false; this.velX = 0; this.velY = 0;
        const [x, y] = getXY(e); this.lastX = x; this.lastY = y; this.downX = x; this.downY = y;
        try { host.setPointerCapture(e.pointerId); } catch (_) {}
      });
      host.addEventListener("pointermove", (e) => {
        const [x, y] = getXY(e);
        if (!this.dragging) {
          this.parallaxX = ((x / Math.max(1, this.width)) - 0.5) * 0.08;
          this.parallaxY = ((y / Math.max(1, this.height)) - 0.5) * 0.06;
          return;
        }
        const dx = x - this.lastX, dy = y - this.lastY;
        if (Math.hypot(x - this.downX, y - this.downY) > 5) this.dragMoved = true;
        this.rotY += dx * 0.008;
        this.rotX = Math.max(-1.05, Math.min(1.15, this.rotX + dy * 0.007));
        this.velY = dx * 0.0038;
        this.velX = dy * 0.0028;
        this.lastX = x; this.lastY = y;
      });
      const end = (e) => {
        if (!this.dragging) return;
        this.dragging = false;
        try { host.releasePointerCapture(e.pointerId); } catch (_) {}
        if (!this.dragMoved) {
          const [x, y] = getXY(e);
          this.pickPartAt(x, y);
        }
      };
      host.addEventListener("pointerup", end);
      host.addEventListener("pointercancel", end);
      host.addEventListener("webglcontextlost", (e) => { e.preventDefault(); });
    }

    pickPartAt(x, y) {
      let best = null, bestScore = Infinity;
      for (const c of this.hitCandidates) {
        const d = Math.hypot(x - c.sx, y - c.sy);
        if (d <= c.pxRadius) {
          const score = d * 0.7 + c.depth * 6;
          if (score < bestScore) { bestScore = score; best = c.id; }
        }
      }
      if (best) {
        this.selectedPartId = best;
        if (this.opts.onPartSelect) this.opts.onPartSelect(best);
      }
    }

    loadModel(modelId, opts) {
      if (!this.gl) return;
      const validId = ["lab-01","lab-02","lab-03","lab-04"].includes(modelId) ? modelId : "lab-01";
      this.modelId = validId;
      disposeAssembly(this.gl, this.assembly);
      this.assembly = createAssembly(this.gl, validId);
      this.rotX = this.assembly.defaultRotX;
      this.rotY = this.assembly.defaultRotY;
      this.zoom = 1.0; this.velX = 0; this.velY = 0;
      if ((!opts || !opts.keepExplode) && typeof opts?.explode === "number") {
        this.explodeTarget = opts.explode;
      }
      if (!this.assembly.parts.some(p => p.id === this.selectedPartId) && this.assembly.parts.length) {
        this.selectedPartId = this.assembly.parts[Math.min(1, this.assembly.parts.length - 1)].id;
      }
      if (this.opts.onPartSelect) this.opts.onPartSelect(this.selectedPartId);
    }

    setTheme(t) { this.theme = t === "light" ? "light" : "dark"; }
    setMode(m) { if (["solid", "cad", "xray"].includes(m)) this.mode = m; }
    setExplode(v) { this.explodeTarget = Math.max(0, Math.min(1, v)); }
    setAutoOrbit(on) { this.autoOrbit = !!on; }
    setSelectedPart(id) { this.selectedPartId = id; }
    zoomBy(d) { this.zoom = Math.max(0.72, Math.min(1.48, this.zoom + d)); }
    resetView() { this.rotX = this.assembly.defaultRotX; this.rotY = this.assembly.defaultRotY; this.zoom = 1.0; this.velX = 0; this.velY = 0; }

    start() {
      const tick = (now) => {
        this.rafId = requestAnimationFrame(tick);
        this.update(now);
        this.renderFrame();
      };
      this.rafId = requestAnimationFrame(tick);
    }

    update(now) {
      this.explodeCurrent += (this.explodeTarget - this.explodeCurrent) * 0.12;
      this.scanTime += 0.016;
      this.ringAngle += 0.003;
      if (!this.dragging) {
        if (this.autoOrbit) {
          this.rotY += 0.004;
          this.spinAngle += 0.016;
        }
        this.rotY += this.velY;
        this.rotX = Math.max(-1.05, Math.min(1.15, this.rotX + this.velX));
        this.velX *= 0.92;
        this.velY *= 0.92;
      }

      this.fpsFrames++;
      if (now - this.fpsLast >= 450) {
        this.fpsValue = Math.min(60, Math.round((this.fpsFrames * 1000) / (now - this.fpsLast)));
        this.fpsFrames = 0;
        this.fpsLast = now;
        if (this.opts.onTelemetry) {
          const verts = this.assembly.parts.reduce((s, p) => s + p.vertCount, 0);
          const scanY = Math.sin(this.scanTime * 0.9) * 2.1;
          this.opts.onTelemetry({
            rotX: ((this.rotX * 180) / Math.PI).toFixed(0),
            rotY: ((((this.rotY * 180) / Math.PI) % 360 + 360) % 360).toFixed(0),
            scanMm: (scanY * 42).toFixed(1),
            verts: verts.toLocaleString(),
            fps: this.fpsValue
          });
        }
      }
    }

    projectToScreen(vpMat, pt) {
      const p = transformPt(vpMat, pt);
      if (p[3] <= 0.1) return null;
      let ndcX = p[0] / p[3] + this.ndcOffsetX;
      let ndcY = p[1] / p[3];
      return {
        x: (ndcX * 0.5 + 0.5) * this.width,
        y: (1 - (ndcY * 0.5 + 0.5)) * this.height,
        w: p[3]
      };
    }

    renderFrame() {
      const gl = this.gl;
      const th = THEMES[this.theme] || THEMES.dark;
      const isDark = this.theme === "dark" ? 1.0 : 0.0;
      const modeVal = this.mode === "cad" ? 1.0 : this.mode === "xray" ? 2.0 : 0.0;
      const scanY = Math.sin(this.scanTime * 0.9) * 2.1;
      const camZ = this.assembly.camDist / this.zoom;

      const proj = mat4Perspective(42 * Math.PI / 180, this.width / Math.max(1, this.height), 0.2, 60.0);
      const view = mat4Translate(0, 0.28, -camZ);
      const vp = mat4Mul(proj, view);
      const camRot = mat4Mul(mat4RotateX(this.rotX + this.parallaxY), mat4RotateY(this.rotY + this.parallaxX));

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // 1. Calibration Point Cloud
      gl.useProgram(this.pointProg);
      const ptModel = mat4Mul(view, mat4Mul(mat4RotateX(this.rotX * 0.5), mat4RotateY(this.rotY * 0.45 + this.ringAngle * 0.8)));
      gl.uniformMatrix4fv(this.pLoc.uProj, false, proj);
      gl.uniformMatrix4fv(this.pLoc.uModel, false, ptModel);
      gl.uniform1f(this.pLoc.uOffsetX, this.ndcOffsetX);
      gl.uniform1f(this.pLoc.uDpr, this.dpr);
      gl.uniform3fv(this.pLoc.uColor, th.pointColor);
      gl.uniform1f(this.pLoc.uAlpha, this.theme === "dark" ? 0.48 : 0.25);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.points.posBuf);
      gl.enableVertexAttribArray(this.pLoc.aPos);
      gl.vertexAttribPointer(this.pLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.points.sizeBuf);
      gl.enableVertexAttribArray(this.pLoc.aSize);
      gl.vertexAttribPointer(this.pLoc.aSize, 1, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.POINTS, 0, this.points.count);
      gl.disableVertexAttribArray(this.pLoc.aSize);

      // 2. Counter-Rotating Gyroscopic Calibration Rings
      gl.useProgram(this.lineProg);
      const ringModel = mat4Mul(view, mat4Mul(camRot, mat4RotateY(this.ringAngle)));
      gl.uniformMatrix4fv(this.lLoc.uProj, false, proj);
      gl.uniformMatrix4fv(this.lLoc.uModel, false, ringModel);
      gl.uniform1f(this.lLoc.uOffsetX, this.ndcOffsetX);
      gl.uniform3fv(this.lLoc.uColor, th.ringColor);
      gl.uniform3fv(this.lLoc.uScanColor, th.cad);
      gl.uniform1f(this.lLoc.uAlpha, this.theme === "dark" ? 0.24 : 0.2);
      gl.uniform1f(this.lLoc.uScanY, scanY);
      gl.uniform1f(this.lLoc.uScanBoost, 0.85);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.rings.buf);
      gl.enableVertexAttribArray(this.lLoc.aPos);
      gl.vertexAttribPointer(this.lLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, this.rings.count);

      // Precompute part world matrices (before view shift for accurate scanY & lighting)
      const partStates = [];
      this.hitCandidates = [];
      for (const p of this.assembly.parts) {
        const exp = this.explodeCurrent;
        const off = [
          p.baseOffset[0] + p.explodeVec[0] * exp,
          p.baseOffset[1] + p.explodeVec[1] * exp,
          p.baseOffset[2] + p.explodeVec[2] * exp
        ];
        const tMat = mat4Translate(off[0], off[1], off[2]);
        const localMat = p.spinSpeed ? mat4Mul(tMat, mat4RotateY(this.spinAngle * p.spinSpeed)) : tMat;
        const worldMat = mat4Mul(camRot, localMat);
        const mvMat = mat4Mul(view, worldMat);

        const anchorLocal = [off[0] + p.calloutAnchor[0], off[1] + p.calloutAnchor[1], off[2] + p.calloutAnchor[2]];
        const centerScr = this.projectToScreen(vp, transformPt(camRot, off));
        const anchorScr = this.projectToScreen(vp, transformPt(camRot, anchorLocal));
        if (centerScr) {
          const pxRadius = (p.hitRadius * (this.height * 0.65)) / Math.max(1.5, centerScr.w);
          this.hitCandidates.push({ id: p.id, sx: centerScr.x, sy: centerScr.y, depth: centerScr.w, pxRadius });
        }
        partStates.push({ p, worldMat, mvMat, centerScr, anchorScr });
      }

      // 3. Solid / X-Ray / CAD Ghost Fill Pass (opaque first, translucent second!)
      gl.useProgram(this.solidProg);
      gl.uniformMatrix4fv(this.sLoc.uProj, false, proj);
      gl.uniform1f(this.sLoc.uOffsetX, this.ndcOffsetX);
      gl.uniform3fv(this.sLoc.uAccentColor, th.accent);
      gl.uniform3fv(this.sLoc.uScanColor, th.cad);
      gl.uniform3fv(this.sLoc.uFogColor, th.fogColor);
      gl.uniform1f(this.sLoc.uMode, modeVal);
      gl.uniform1f(this.sLoc.uIsDark, isDark);
      gl.uniform1f(this.sLoc.uScanY, scanY);
      gl.uniform3fv(this.sLoc.uCamPos, [0, 0, camZ]);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.0, 1.0);

      const drawSolidPart = (st) => {
        const p = st.p;
        const isSel = p.id === this.selectedPartId ? 1.0 : 0.0;
        let baseColor = th.metalMid;
        if (p.role === "outer") baseColor = th.metalOuter;
        else if (p.role === "dark") baseColor = th.metalDark;
        else if (p.role === "accent") baseColor = th.accent;
        else if (p.role === "cad") baseColor = th.cad;

        gl.uniformMatrix4fv(this.sLoc.uModel, false, st.mvMat);
        gl.uniformMatrix3fv(this.sLoc.uNormalMat, false, mat3FromMat4(st.worldMat));
        gl.uniform3fv(this.sLoc.uBaseColor, baseColor);
        gl.uniform1f(this.sLoc.uAlpha, 1.0);
        gl.uniform1f(this.sLoc.uSelected, isSel);
        gl.uniform1f(this.sLoc.uIsCore, p.isCore ? 1.0 : 0.0);

        gl.bindBuffer(gl.ARRAY_BUFFER, p.posBuf);
        gl.enableVertexAttribArray(this.sLoc.aPos);
        gl.vertexAttribPointer(this.sLoc.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.normBuf);
        gl.enableVertexAttribArray(this.sLoc.aNormal);
        gl.vertexAttribPointer(this.sLoc.aNormal, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, p.vertCount);
      };

      const isTranslucentPass = this.mode === "cad" || this.mode === "xray";
      if (!isTranslucentPass) {
        gl.depthMask(true);
        for (const st of partStates) drawSolidPart(st);
      } else {
        // Draw core parts with depthMask on in X-ray
        gl.depthMask(true);
        for (const st of partStates) {
          if (this.mode === "xray" && (st.p.isCore || st.p.id === this.selectedPartId)) drawSolidPart(st);
        }
        // Translucent shells
        gl.depthMask(false);
        for (const st of partStates) {
          if (!(this.mode === "xray" && (st.p.isCore || st.p.id === this.selectedPartId))) drawSolidPart(st);
        }
        gl.depthMask(true);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.disableVertexAttribArray(this.sLoc.aNormal);

      // 4. Crisp CAD Structural Edge Lines Pass
      gl.useProgram(this.lineProg);
      gl.uniformMatrix4fv(this.lLoc.uProj, false, proj);
      gl.uniform1f(this.lLoc.uOffsetX, this.ndcOffsetX);
      gl.uniform3fv(this.lLoc.uScanColor, th.cad);
      gl.uniform1f(this.lLoc.uScanY, scanY);
      gl.uniform1f(this.lLoc.uScanBoost, this.mode === "cad" ? 1.0 : 0.7);
      for (const st of partStates) {
        const p = st.p;
        const isSel = p.id === this.selectedPartId;
        let col = th.edgeBase;
        let alpha = this.mode === "cad" ? 0.85 : this.mode === "xray" ? 0.35 : 0.22;
        if (isSel) { col = th.accent; alpha = 0.96; }
        else if (p.role === "accent" && this.mode !== "solid") { col = th.accent; alpha = 0.88; }
        else if (this.mode === "cad" || p.role === "cad") { col = th.cad; alpha = this.mode === "cad" ? 0.82 : 0.42; }

        gl.uniformMatrix4fv(this.lLoc.uModel, false, st.mvMat);
        gl.uniform3fv(this.lLoc.uColor, col);
        gl.uniform1f(this.lLoc.uAlpha, alpha);
        gl.bindBuffer(gl.ARRAY_BUFFER, p.edgeBuf);
        gl.enableVertexAttribArray(this.lLoc.aPos);
        gl.vertexAttribPointer(this.lLoc.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.LINES, 0, p.edgeCount);
      }

      // 5. Ultra-crisp 2D Vector HUD Overlay
      this.renderHud(vp, partStates, th);
    }

    renderHud(vp, partStates, th) {
      const ctx = this.hudCtx;
      const w = this.width, h = this.height;
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.clearRect(0, 0, w, h);

      // Dashed orange explode vectors
      if (this.explodeCurrent > 0.05) {
        const oScr = this.projectToScreen(vp, [0, 0, 0]);
        if (oScr) {
          ctx.save();
          ctx.strokeStyle = th.explodeLine;
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1;
          for (const st of partStates) {
            if (!st.centerScr) continue;
            if (Math.hypot(st.p.explodeVec[0], st.p.explodeVec[1], st.p.explodeVec[2]) < 0.05) continue;
            ctx.beginPath();
            ctx.moveTo(oScr.x, oScr.y);
            ctx.lineTo(st.centerScr.x, st.centerScr.y);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Selected part 45° laser callout leader
      const selSt = partStates.find(s => s.p.id === this.selectedPartId);
      if (selSt && selSt.anchorScr) {
        const px = selSt.anchorScr.x, py = selSt.anchorScr.y;
        const dirX = px > w * 0.72 ? -1 : 1;
        const dirY = py < h * 0.3 ? 1 : -1;
        const elbowX = Math.max(30, Math.min(w - 30, px + dirX * 32));
        const elbowY = Math.max(92, Math.min(h - 102, py + dirY * 26));
        const txt = selSt.p.label;

        ctx.font = '600 12px "JetBrains Mono", ui-monospace, Menlo, monospace';
        const tw = ctx.measureText(txt).width;
        const bw = tw + 16, bh = 26;
        const bx = Math.max(16, Math.min(w - bw - 16, dirX > 0 ? elbowX + 10 : elbowX - 10 - bw));
        const by = Math.max(84, Math.min(h - bh - 92, elbowY - bh / 2));

        ctx.save();
        ctx.strokeStyle = th.hudBorderActive;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = th.hudBorderActive;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(elbowX, elbowY);
        ctx.lineTo(dirX > 0 ? bx : bx + bw, by + bh / 2);
        ctx.stroke();

        ctx.fillStyle = th.hudBg;
        ctx.strokeStyle = th.hudBorderActive;
        ctx.lineWidth = 1;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = th.hudInk;
        ctx.textBaseline = "middle";
        ctx.fillText(txt, bx + 8, by + bh / 2 + 0.5);
        ctx.restore();
      }

      // Rotating XYZ Orientation Triad (bottom-right above dock on desktop, top-left safe spot on mobile)
      const tx = w >= 1024 ? w - 42 : 34;
      const ty = w >= 1024 ? 204 : h - 34;
      const camRot = mat4Mul(mat4RotateX(this.rotX), mat4RotateY(this.rotY));
      const axes = [
        { v: [1,0,0], label: "X", color: "#FF4D00" },
        { v: [0,1,0], label: "Y", color: this.theme === "dark" ? "#00D4FF" : "#0052FF" },
        { v: [0,0,1], label: "Z", color: th.triadZ }
      ];
      ctx.save();
      ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const len = 19;
      for (const a of axes) {
        const tp = transformPt(camRot, a.v);
        ctx.strokeStyle = a.color; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + tp[0] * len, ty - tp[1] * len); ctx.stroke();
        ctx.fillStyle = a.color; ctx.fillText(a.label, tx + tp[0] * (len + 9), ty - tp[1] * (len + 9));
      }
      ctx.fillStyle = th.triadZ; ctx.beginPath(); ctx.arc(tx, ty, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    renderFallback() {
      const ctx = this.hudCtx;
      if (!ctx) return;
      ctx.fillStyle = "#00D4FF";
      ctx.font = '600 13px ui-monospace, monospace';
      ctx.fillText("WebGL context unavailable on this browser", 24, 48);
    }
  }

  global.WebGLCADWorkbench = WebGLCADWorkbench;
})(window);
