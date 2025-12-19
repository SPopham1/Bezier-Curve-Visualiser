//This simple fragment shader just passes the colour along the pipe.

// For this exercise, you should not need to change this.

precision mediump float;

		varying vec4 vColor;

		void main(void) {
			gl_FragColor = vColor;
		}

