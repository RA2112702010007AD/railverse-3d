import * as THREE from 'three';

/**
 * Extruded realistic I-section Indian Broad Gauge 60kg/m steel rail profile.
 */
export function createSteelRailGeometry(lengthM: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Cross section in meters (width ~0.15m base, height ~0.172m)
  shape.moveTo(-0.075, 0);
  shape.lineTo(0.075, 0);
  shape.lineTo(0.075, 0.022);
  shape.lineTo(0.016, 0.036);
  shape.lineTo(0.014, 0.122);
  shape.lineTo(0.038, 0.132);
  shape.lineTo(0.038, 0.168);
  shape.lineTo(0.028, 0.174);
  shape.lineTo(-0.028, 0.174);
  shape.lineTo(-0.038, 0.168);
  shape.lineTo(-0.038, 0.132);
  shape.lineTo(-0.014, 0.122);
  shape.lineTo(-0.016, 0.036);
  shape.lineTo(-0.075, 0.022);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: lengthM,
    bevelEnabled: false,
    steps: 1,
  });
  // Rotate so extrusion runs along X-axis centered at 0
  geo.rotateY(Math.PI / 2);
  geo.translate(-lengthM / 2, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sloped trapezoidal crushed-stone ballast embankment prism.
 */
export function createBallastBedGeometry(lengthM: number, topWidthM: number): THREE.ExtrudeGeometry {
  const halfTop = topWidthM / 2;
  const halfBottom = halfTop + 0.65;
  const height = 0.24;

  const shape = new THREE.Shape();
  shape.moveTo(-halfBottom, 0);
  shape.lineTo(halfBottom, 0);
  shape.lineTo(halfTop, height);
  shape.lineTo(-halfTop, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: lengthM,
    bevelEnabled: false,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-lengthM / 2, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * LatheGeometry for realistic Broad Gauge flanged steel railway wheel (diameter 1.09 m / radius 0.545 m).
 */
export function createFlangedWheelGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.08, -0.07),
    new THREE.Vector2(0.18, -0.07),
    new THREE.Vector2(0.22, -0.03),
    new THREE.Vector2(0.46, -0.03),
    new THREE.Vector2(0.48, -0.068),
    new THREE.Vector2(0.54, -0.068), // Tread outer edge
    new THREE.Vector2(0.545, 0.045), // Tread inner root
    new THREE.Vector2(0.578, 0.056), // Wheel flange peak
    new THREE.Vector2(0.578, 0.072),
    new THREE.Vector2(0.48, 0.072),
    new THREE.Vector2(0.46, 0.03),
    new THREE.Vector2(0.22, 0.03),
    new THREE.Vector2(0.18, 0.07),
    new THREE.Vector2(0.08, 0.07),
  ];
  const geo = new THREE.LatheGeometry(points, 24);
  geo.rotateX(Math.PI / 2); // Align axle along Z-axis
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved vaulted LHB roof crown shell matching real-world 3.24 m coach width.
 */
export function createCurvedRoofGeometry(lengthM: number, widthM: number): THREE.ExtrudeGeometry {
  const halfW = widthM / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.quadraticCurveTo(-halfW * 0.9, 0.36, 0, 0.42);
  shape.quadraticCurveTo(halfW * 0.9, 0.36, halfW, 0);
  shape.lineTo(halfW - 0.08, -0.04);
  shape.quadraticCurveTo(0, 0.32, -halfW + 0.08, -0.04);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: lengthM,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-lengthM / 2, 0, 0);
  geo.computeVertexNormals();
  return geo;
}
