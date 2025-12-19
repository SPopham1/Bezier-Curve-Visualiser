/* Interactive Bezier Spline Drawing Exercise
 *
 * This lab exercise requires you to draw a Bezier spline using a WebGL LineStrip.
 *
 * The provided code draws the control points and connecting lines between them.
 * It also detects the use of the mouse to allow supporting selecting and moving
 * the control points around the screen.
 *
 * You must add the code to process mouse actions, compute the spline from the
 * control point values and make the WebGL calls to draw the corresponding line strip.
 *
 */

var canvas; // html canvas that will host WebGL
var gl; //WebGL context
var mMatrix = glMatrix.mat4.create(); // model matrix
var vMatrix = glMatrix.mat4.create(); // view matrix
var mvMatrix = glMatrix.mat4.create(); // modelview matrix
var pMatrix = glMatrix.mat4.create(); //projection matrix
var shaderProgram; //shader program object

// resize() sets up the size of the rendered area in both the web page
// and the WebGL context.
function resize() {
  side = 500; // a 500 pixel square area
  canvas.width = side;
  canvas.height = side;
  gl.viewport(0, 0, side, side); // top left is 0,0

  // An orthographic projection with Z in range +1/-1, X,Y are +/- half side.
  glMatrix.mat4.orthoNO(
    pMatrix,
    -side / 2.0,
    side / 2.0,
    -side / 2.0,
    side / 2.0,
    1.0,
    -1.0,
    1.0
  );
}

function init() {
  canvas = document.getElementById("glcanvas");

  try {
    gl = canvas.getContext("webgl");
  } catch (e) {
    alert("Could not initialize WebGL");
    return false;
  }

  resize();

  initShaders();
  createGeometry();

  gl.clearColor(0.1, 0.15, 0.15, 1.0);
  gl.enable(gl.DEPTH_TEST);
  return true;
}

// This function fetches and compiles a fragment shader from a DOM element.
function getShaderFragment(gl, src) {
  var shader;
  shader = gl.createShader(gl.FRAGMENT_SHADER);

  gl.shaderSource(shader, src);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    alert(gl.getShaderInfoLog(shader));
    return null;
  }

  return shader;
}

// This function fetches and compiles a vertex shader from a DOM element.
function getShaderVertex(gl, src) {
  var shader;
  shader = gl.createShader(gl.VERTEX_SHADER);

  gl.shaderSource(shader, src);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    alert(gl.getShaderInfoLog(shader));
    return null;
  }

  return shader;
}

function initShaders() {
  // create the shaders from the HTML DIVs.
  var fragmentShader = getShaderFragment(gl, PlaygroundGetFragmentShader());
  var vertexShader = getShaderVertex(gl, PlaygroundGetVertexShader());

  // build a WebGL shading program using a vertex and fragment shader.
  shaderProgram = gl.createProgram();
  gl.attachShader(shaderProgram, vertexShader);
  gl.attachShader(shaderProgram, fragmentShader);
  gl.linkProgram(shaderProgram);

  if (!gl.getProgramParameter(shaderProgram, gl.LINK_STATUS)) {
    alert("Could not initialise shaders");
  }

  // make this the current rendering program
  gl.useProgram(shaderProgram);

  // setup the variables
  shaderProgram.vertexPositionAttribute = gl.getAttribLocation(
    shaderProgram,
    "aVertexPosition"
  );
  gl.enableVertexAttribArray(shaderProgram.vertexPositionAttribute);

  shaderProgram.vertexColorAttribute = gl.getAttribLocation(
    shaderProgram,
    "aVertexColor"
  );
  gl.enableVertexAttribArray(shaderProgram.vertexColorAttribute);

  shaderProgram.pMatrixUniform = gl.getUniformLocation(
    shaderProgram,
    "uPMatrix"
  );
  shaderProgram.mvMatrixUniform = gl.getUniformLocation(
    shaderProgram,
    "uMVMatrix"
  );
}

// These are the WebGL buffers that will hold the data we need to render
var triangleVertexPositionBuffer; // control point positions
var triangleVertexColorBuffer; // control point colours
var lineVertexPositionBuffer; // connecting line positions
var lineVertexColorBuffer; // connecting line colours
var splineVertexPositionBuffer; // connecting spline positions
var splineVertexColorBuffer; // connecting spline colours

var positions = [-50, -50, 0, -50, 50, 0, 50, 50, 0, 50, -50, 0];

var quad = [
  -4.0, -4.0, 0.0, 4.0, -4.0, 0.0, 4.0, 4.0, 0.0, -4.0, -4.0, 0.0, 4.0, 4.0,
  0.0, -4.0, 4.0, 0.0,
];

var vertices = new Array(3 * 6 * 4);

// These are the colours used for the control point triangles
var tri_colours = [
  0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0,
  1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0,

  0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0,
  1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0,

  0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0,
  1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0,

  0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0,
  1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0, 0.0, 1.0,
];

// These are the colours used for the connecting line strip
var line_colours = [
  0.5, 0.5, 0.5, 1.0, 0.5, 0.5, 0.5, 1.0, 0.5, 0.5, 0.5, 1.0, 0.5, 0.5, 0.5,
  1.0,
];

var spline_colours = new Array(64 * 4);
for (let i = 0; i < 64; i++) {
  spline_colours[i * 4] = 1.0; // Red
  spline_colours[i * 4 + 1] = 1.0; // Green
  spline_colours[i * 4 + 2] = 0.0; // Blue
  spline_colours[i * 4 + 3] = 1.0; // Alpha
}

var lineStrip = new Array(64 * 3); // 64 vertices * 3 components (x,y,z)

var selectedControlPoint = -1;

function createGeometry() {
  // create the buffers for the control point triangles

  triangleVertexPositionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangleVertexPositionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
  triangleVertexPositionBuffer.itemSize = 3;
  triangleVertexPositionBuffer.numItems = 24;

  triangleVertexColorBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangleVertexColorBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(tri_colours),
    gl.DYNAMIC_DRAW
  );
  triangleVertexColorBuffer.itemSize = 4;
  triangleVertexColorBuffer.numItems = 24;

  // create the buffers for the control point linking line strip

  lineVertexPositionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, lineVertexPositionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.DYNAMIC_DRAW);
  lineVertexPositionBuffer.itemSize = 3;
  lineVertexPositionBuffer.numItems = 4;

  lineVertexColorBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, lineVertexColorBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(line_colours),
    gl.DYNAMIC_DRAW
  );
  lineVertexColorBuffer.itemSize = 4;
  lineVertexColorBuffer.numItems = 4;

  splineVertexPositionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, splineVertexPositionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineStrip), gl.DYNAMIC_DRAW);
  splineVertexPositionBuffer.itemSize = 3;
  splineVertexPositionBuffer.numItems = 64;

  splineVertexColorBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, splineVertexColorBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array(spline_colours),
    gl.DYNAMIC_DRAW
  );
  splineVertexColorBuffer.itemSize = 4;
  splineVertexColorBuffer.numItems = 64;
}

function generateTriangles() {
  // Create the list of triangles to draw the control points.
  // this translates the control points into pairs of triangles that form
  // a quad at each of the four control points.
  for (
    let t = 0;
    t < 4;
    t += 1 // for each control point
  ) {
    for (
      let v = 0;
      v < 6;
      v += 1 // the 3 vertices for each of two triangles
    ) {
      vertices[t * 18 + v * 3 + 0] = positions[t * 3 + 0] + quad[v * 3 + 0];
      vertices[t * 18 + v * 3 + 1] = positions[t * 3 + 1] + quad[v * 3 + 1];
      vertices[t * 18 + v * 3 + 2] = quad[v * 3 + 2];
    }
  }
}

function generateSpline() {
  var numSegments = 64;

  for (let i = 0; i < numSegments; i++) {
    var t = i / (numSegments - 1);

    var points = [
      [positions[0], positions[1]],
      [positions[3], positions[4]],
      [positions[6], positions[7]],
      [positions[9], positions[10]],
    ];

    while (points.length > 1) {
      var newPoints = [];
      for (let j = 0; j < points.length - 1; j++) {
        var x = (1 - t) * points[j][0] + t * points[j + 1][0];
        var y = (1 - t) * points[j][1] + t * points[j + 1][1];
        newPoints.push([x, y]);
      }
      points = newPoints;
    }

    lineStrip[i * 3] = points[0][0];
    lineStrip[i * 3 + 1] = points[0][1];
    lineStrip[i * 3 + 2] = 0.0;
  }
}

function drawScene() {
  // clear the screen

  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // we have scope to apply a transformation here, but don't use it
  // for this application.

  glMatrix.mat4.identity(mvMatrix);

  // the shader code to run for this case.

  gl.useProgram(shaderProgram);

  // draw triangles

  // setup the vertex position buffer of the control point triangles
  gl.bindBuffer(gl.ARRAY_BUFFER, triangleVertexPositionBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(vertices));
  gl.vertexAttribPointer(
    shaderProgram.vertexPositionAttribute,
    triangleVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // setup the vertex colour buffer of the control point triangles
  gl.bindBuffer(gl.ARRAY_BUFFER, triangleVertexColorBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(tri_colours));
  gl.vertexAttribPointer(
    shaderProgram.vertexColorAttribute,
    triangleVertexColorBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // setup the shared modelview and projection matrix
  gl.uniformMatrix4fv(shaderProgram.pMatrixUniform, false, pMatrix);
  gl.uniformMatrix4fv(shaderProgram.mvMatrixUniform, false, mvMatrix);

  // draw the control point triangles
  gl.drawArrays(gl.TRIANGLES, 0, triangleVertexPositionBuffer.numItems);

  // draw lines

  // setup the vertex position buffer
  gl.bindBuffer(gl.ARRAY_BUFFER, lineVertexPositionBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(positions));
  gl.vertexAttribPointer(
    shaderProgram.vertexPositionAttribute,
    lineVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // setup the vertex colour buffer
  gl.bindBuffer(gl.ARRAY_BUFFER, lineVertexColorBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(line_colours));
  gl.vertexAttribPointer(
    shaderProgram.vertexColorAttribute,
    lineVertexColorBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // setup the shared modelview and projection matrix
  gl.uniformMatrix4fv(shaderProgram.pMatrixUniform, false, pMatrix);
  gl.uniformMatrix4fv(shaderProgram.mvMatrixUniform, false, mvMatrix);

  // draw the connecting lines as a linestrip
  gl.drawArrays(gl.LINE_STRIP, 0, lineVertexPositionBuffer.numItems);

  // draw spline

  // setup the vertex position buffer for spline
  gl.bindBuffer(gl.ARRAY_BUFFER, splineVertexPositionBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(lineStrip));
  gl.vertexAttribPointer(
    shaderProgram.vertexPositionAttribute,
    splineVertexPositionBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // setup the vertex colour buffer for spline
  gl.bindBuffer(gl.ARRAY_BUFFER, splineVertexColorBuffer);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(spline_colours));
  gl.vertexAttribPointer(
    shaderProgram.vertexColorAttribute,
    splineVertexColorBuffer.itemSize,
    gl.FLOAT,
    false,
    0,
    0
  );

  // setup shared modelview and projection matrix
  gl.uniformMatrix4fv(shaderProgram.pMatrixUniform, false, pMatrix);
  gl.uniformMatrix4fv(shaderProgram.mvMatrixUniform, false, mvMatrix);

  // draw spline as a line strip
  gl.drawArrays(gl.LINE_STRIP, 0, splineVertexPositionBuffer.numItems);

  gl.flush(); // make sure all rendering commands are executed.
}

// This function is called when the mouse button is pressed.
// x,y are the mouse positions in window coordinates.
function mouse_pressed(x, y) {
  // You will find it useful to have translated the mouse pixel position
  // into the WebGL coordinate system
  x = x - 250;
  y = -(y - 250);

  // check if mouse over control point
  var threshold = 8.0;

  for (let i = 0; i < 4; i++) {
    var px = positions[i * 3];
    var py = positions[i * 3 + 1];
    var dist = Math.sqrt((x - px) * (x - px) + (y - py) * (y - py));

    if (dist < threshold) {
      selectedControlPoint = i;

      // change colour to red
      for (let v = 0; v < 6; v++) {
        tri_colours[i * 24 + v * 4 + 0] = 1.0; // Red
        tri_colours[i * 24 + v * 4 + 1] = 0.0; // Green
        tri_colours[i * 24 + v * 4 + 2] = 0.0; // Blue
      }
      break;
    }
  }

  // update everything and redraw.
  update();
}

// This function is called when the mouse is moved.
// x,y are the mouse positions in window coordinates.
function mouse_moved(x, y) {
  if (selectedControlPoint >= 0) {
    // translate mouse position to WebGL coords
    x = x - 250;
    y = -(y - 250);

    // update selected control point's position
    positions[selectedControlPoint * 3] = x;
    positions[selectedControlPoint * 3 + 1] = y;

    update();
  }
}

// This function is called when the  mouse button is released.
// x,y are the mouse positions in window coordinates.
function mouse_released(x, y) {
  if (selectedControlPoint >= 0) {
    // change colour back to green
    for (let v = 0; v < 6; v++) {
      tri_colours[selectedControlPoint * 24 + v * 4 + 0] = 0.0; // Red
      tri_colours[selectedControlPoint * 24 + v * 4 + 1] = 1.0; // Green
      tri_colours[selectedControlPoint * 24 + v * 4 + 2] = 0.0; // Blue
    }

    // unselect control point
    selectedControlPoint = -1;
    update();
  }
}

function update() {
  generateTriangles(); // update control point triangles and link lines
  generateSpline(); // update spline line vertices
  drawScene(); // redraw the updated scene
}

// This code is run once at the start to get things setup and running.
if (init()) {
  update(); // initial drawing of scene
  setup_mouse_events("glcanvas"); // set up mouse event handling
}
