/* A single textured mesh, reconstructed from the three portrait silhouettes.
   Geometry and texture coordinates stay fixed during rotation.
   Camera-facing weights suppress competing projections around each reference view. */
function createPortraitModel(container) {
  const photo = container.querySelector('img');
  const canvas = document.createElement('canvas');
  canvas.className = 'portrait-model';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', {alpha: true, antialias: true});
  if (!gl) return () => {};

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const width = 560;
  const rear = new Image();
  const profile = new Image();
  rear.src = container.dataset.rear;
  profile.src = container.dataset.profile;
  let indexCount = 0, lastAngle, angleUniform, aspectUniform;
  let progress = 0;

  function silhouette(image, height) {
    const source = document.createElement('canvas');
    source.width = width;
    source.height = height;
    const context = source.getContext('2d', {willReadFrequently: true});
    context.drawImage(image, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height).data;
    const spans = Array.from({length: height}, (_, y) => {
      const start = y * width * 4;
      let left = 0, right = width - 1;
      while (left < right && pixels[start + left * 4 + 3] < 102) left++;
      while (right > left && pixels[start + right * 4 + 3] < 102) right--;
      return left < right ? [(left + right) / 2, (right - left) / 2] : null;
    });
    const first = spans.findIndex(Boolean);
    const last = spans.findLastIndex(Boolean);
    return {pixels, spans, first, last};
  }

  // Landmarks are measured from each full image at a height of 450 pixels.
  // Smooth the slope between landmarks to avoid a visible ridge at the collar.
  function heightMapper(landmarks, height) {
    const scale = (height-1)/450;
    const slopes = landmarks.slice(1).map(([y, v], i) => {
      const [previous, source] = landmarks[i];
      return (v-source)/(y-previous);
    });
    const tangents = [slopes[0], ...slopes.slice(1).map((slope, i) => {
      return slope*slopes[i] > 0 ? 2*slope*slopes[i]/(slope+slopes[i]) : 0;
    }), slopes[slopes.length-1]];
    return y => {
      const place = y/scale;
      let i = 1;
      while (i < landmarks.length-1 && place > landmarks[i][0]) i++;
      const [from,a] = landmarks[i-1], [to,b] = landmarks[i];
      const t = Math.max(0, Math.min(1, (place-from)/(to-from)));
      const u = 1-t;
      return scale * (u*u*(1+2*t)*a + t*t*(3-2*t)*b +
        t*u*(to-from)*(u*tangents[i-1]-t*tangents[i]));
    };
  }

  function spanAt(view, row) {
    const y = Math.max(view.first, Math.min(view.last, row));
    const low = Math.floor(y), high = Math.ceil(y);
    const from = view.spans[low] || view.spans[high] || view.spans[view.first];
    const to = view.spans[high] || from;
    return from.map((value, i) => value + (to[i]-value)*(y-low));
  }

  function smooth(a, b, x) {
    const t = Math.max(0, Math.min(1, (x-a)/(b-a)));
    return t*t*(3-2*t);
  }

  function textureU([center, radius], offset) {
    return (center + Math.max(-.96, Math.min(.96, offset))*radius + .5)/width;
  }

  function buildMesh(height) {
    const front = silhouette(photo, height), side = silhouette(profile, height), back = silhouette(rear, height);
    if ([front, side, back].some(view => view.first < 0)) return null;
    const sideHeight = heightMapper([[0,0],[19,10],[77,74],[101,94],[127,128],
      [143,143],[265,268],[343,337],[394,391],[416,414],[450,450]], height);
    const backHeight = heightMapper([[0,0],[19,8],[80,77],[125,116],[145,139],
      [392,392],[416,416],[450,450]], height);
    const vertices = [], faces = [];
    const levels = 382, segments = 152;
    const sideAxis = side.spans[Math.round((side.first+side.last)*.5)][0];
    const scale = (front.last-front.first)/(side.last-side.first);
    const aspect = width/height;

    for (let level = 0; level <= levels; level++) {
      const t = level/levels;
      const y = front.first + t*(front.last-front.first);
      const frontSpan = spanAt(front,y);
      const [center, radius] = frontSpan;
      const sy = Math.max(side.first, Math.min(side.last, sideHeight(y)));
      const by = Math.max(back.first, Math.min(back.last, backHeight(y)));
      const sideSpan = spanAt(side,sy), backSpan = spanAt(back,by);
      const [sideCenter, depth] = sideSpan;
      const relativeY = y*450/height;
      const forward = (sideCenter-sideAxis)*scale;
      const head = smooth(37,68,relativeY) * (1-smooth(117,132,relativeY));

      for (let j=0; j<segments; j++) {
        const theta = j/segments * Math.PI*2;
        const nx = Math.sin(theta), nz = Math.cos(theta);
        const longitude = Math.abs(Math.acos(nz));
        // Keep the nose ridge near the center of the face by rounding its depth
        // more tightly than the jacket and rear of the head.
        const shapeZ = nz > 0 ? nz ** (1 + head*.22) : nz;
        const x = (center-width*.5 + nx*radius) / width * aspect;
        const z = (forward + shapeZ*depth*scale) / width * aspect;
        const sideIn = smooth(.83,1.16,longitude);
        const backIn = smooth(1.94,2.32,longitude);
        vertices.push(x, .5-y/height, z,
          textureU(frontSpan,nx), (y+.5)/height,
          textureU(sideSpan,shapeZ), (sy+.5)/height,
          textureU(backSpan,-nx), (by+.5)/height, sideIn, backIn,
          (center-width*.5)/height, forward/height, radius/height, depth*scale/height,
          (sideSpan[0]+.5)/width, sideSpan[1]/width);

        if (level === 0) continue;
        const prev = (level-1)*segments;
        const next = (j+1)%segments;
        faces.push(prev+j, prev+next, prev+j+segments, prev+next, prev+next+segments, prev+j+segments);
      }
    }
    // Close the crown and the lower hem with rings connected to center vertices.
    for (const level of [0, levels]) {
      const ring = level*segments;
      const middle = vertices.length/17;
      const near = vertices.slice(ring*17, ring*17+17);
      const far = vertices.slice((ring+segments/2)*17, (ring+segments/2)*17+17);
      vertices.push(...near.map((value,i) => (value+far[i])*.5));
      for(let j=0;j<segments;j++) faces.push(middle, ring+j, ring+(j+1)%segments);
    }
    return {vertices: new Float32Array(vertices), faces: new Uint16Array(faces), views: [front, side, back]};
  }

  function shader(type, source) {
    const code = gl.createShader(type);
    gl.shaderSource(code, source);
    gl.compileShader(code);
    if (!gl.getShaderParameter(code, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(code));
    return code;
  }

  function prepare() {
    const height = Math.round(width*photo.naturalHeight/photo.naturalWidth);
    const mesh = buildMesh(height);
    if (!mesh) return;
    const vertex = shader(gl.VERTEX_SHADER, `
      attribute vec3 position;
      attribute vec2 frontUV;
      attribute vec2 sideUV;
      attribute vec2 backUV;
      attribute vec2 blendWeights;
      attribute vec4 profileBounds;
      attribute vec2 profileTexture;
      uniform mediump float angle;
      uniform float aspect;
      varying vec4 frontSide;
      varying vec4 backBlend;
      varying vec2 projectedSide;
      void main() {
        float c = cos(angle), s = sin(angle);
        float x = position.x*c + position.z*s;
        float z = position.z*c - position.x*s;
        gl_Position = vec4(x*2.0/aspect, position.y*2.0, -z, 1.0);
        frontSide = vec4(frontUV, sideUV);
        backBlend = vec4(backUV, blendWeights);
        float center = dot(profileBounds.xy, vec2(c,s));
        float span = max(.0001, length(profileBounds.zw * vec2(c,s)));
        float profileX = clamp((x-center)/span * sign(s), -.96, .96);
        projectedSide = vec2(profileTexture.x + profileTexture.y*profileX, profileX);
      }`);
    const fragment = shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec4 frontSide;
      varying vec4 backBlend;
      varying vec2 projectedSide;
      uniform mediump float angle;
      uniform sampler2D frontMap;
      uniform sampler2D sideMap;
      uniform sampler2D backMap;
      void main() {
        vec3 front = texture2D(frontMap, frontSide.xy).rgb;
        vec3 side = texture2D(sideMap, frontSide.zw).rgb;
        vec3 back = texture2D(backMap, backBlend.xy).rgb;
        float fromFront = cos(angle);
        // Give the calibrated side capture full ownership of a true profile.
        // At adjoining angles only the foreshortened rim returns to the atlas.
        float transition = smoothstep(0.67, 0.92, abs(sin(angle)));
        // Move a narrow overlap from the back toward the front of the
        // visible profile instead of superimposing both sets of features.
        float edge = mix(-1.16, 1.16, transition);
        float profile = smoothstep(-0.115, 0.115, edge-projectedSide.y);
        float frontal = smoothstep(0.93, 0.999, fromFront);
        float rear = smoothstep(0.90, 0.998, -fromFront);
        vec3 surface = mix(mix(front, side, backBlend.z), back, backBlend.w);
        surface = mix(surface, front, frontal);
        surface = mix(surface, back, rear);
        // Sample across the projected width near the profile. This avoids
        // dragging a thin strip of the zipper across the curved silhouette.
        vec3 sideCapture = texture2D(sideMap, vec2(projectedSide.x, frontSide.w)).rgb;
        gl_FragColor = vec4(mix(surface, sideCapture, profile), 1.0);
      }
    `);
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.useProgram(program);
    angleUniform = gl.getUniformLocation(program, 'angle');
    aspectUniform = gl.getUniformLocation(program, 'aspect');

    const vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
    for (const [attribute, size, offset] of [['position',3,0],['frontUV',2,12],['sideUV',2,20],['backUV',2,28],['blendWeights',2,36],['profileBounds',4,44],['profileTexture',2,60]]) {
      const index = gl.getAttribLocation(program, attribute);
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, 68, offset);
    }
    ['frontMap', 'sideMap', 'backMap'].forEach((name, unit) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE,
        new Uint8Array(mesh.views[unit].pixels.buffer));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
    });
    const faces = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.faces, gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
    indexCount = mesh.faces.length;
    container.append(canvas);
    container.classList.add('portrait-model-ready');
    render(progress);
  }

  function render(value) {
    progress = value;
    if (!indexCount || preference.matches) return;
    const angle = value*Math.PI*2;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    const width = Math.max(1, Math.round(container.clientWidth*ratio));
    const height = Math.max(1, Math.round(container.clientHeight*ratio));
    if (angle === lastAngle && canvas.width === width && canvas.height === height) return;
    lastAngle = angle;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0,0,width,height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(angleUniform, angle);
    gl.uniform1f(aspectUniform, width/height);
    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
  }

  canvas.addEventListener('webglcontextlost', () => {
    indexCount = 0;
    container.classList.remove('portrait-model-ready');
  });
  Promise.all([photo.decode(), rear.decode(), profile.decode()]).then(prepare).catch(() => {});
  return render;
}
