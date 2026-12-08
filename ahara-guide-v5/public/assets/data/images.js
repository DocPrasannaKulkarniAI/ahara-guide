/* Approved food photographs, written by tools/image-review.html.
   Each key is a food code. Commons entry:  {s:'commons', f:'File name.jpg', a:'Author', l:'CC BY-SA 4.0', lu:'licence URL', p:'file page URL'}
   Stock entry:  {s:'unsplash'|'pexels'|'pixabay', u:'direct image URL', p:'photo page URL', a:'Photographer', l:'licence name', lu:'licence URL'}
   Foods with no entry here are looked up live on Wikimedia Commons (see assets/js/foodimg.js) and are labelled as automatic matches.
   Set auto to false to show only approved photographs. */
window.DP_IMAGES = window.DP_IMAGES || {};
window.DP_IMAGES_CFG = { auto: true };
