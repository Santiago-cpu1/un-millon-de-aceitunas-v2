// Se carga antes que nada: así en el móvil sale su portada desde el primer momento, sin esperar a que cargue el juego.
if (matchMedia('(pointer: coarse)').matches || location.search.includes('movil')) document.documentElement.classList.add('touch');
