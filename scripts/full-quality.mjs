/**
 * Pictures of the map at full quality. These scripts draw it without a
 * graphics chip, and the site saves work on such machines (see smooth.ts);
 * here it is told of a chip. Open the page with reduced motion, too: slow
 * flights would make it save work all the same.
 */
export const fullQuality = (page) =>
  page.addInitScript(() => {
    const UNMASKED_RENDERER_WEBGL = 0x9246;
    const read = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name) {
      return name === UNMASKED_RENDERER_WEBGL ? "A graphics chip" : read.call(this, name);
    };
  });
