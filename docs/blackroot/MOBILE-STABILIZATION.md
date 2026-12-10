# Blackroot v0.11.1 mobile stabilization

The feature branch starts at production checkpoint `2523897`. The supplied Safari SVG is an annotated layout sketch without device metrics. The sketch places iOS indicators in the right strip. A webpage can draw through CSS safe insets within the browser viewport and should keep actionable controls clear of those insets. Pixels outside the viewport, including any system-reserved area, need confirmation on the device. [WebKit safe-area guidance](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)

## Viewport and controls

- `viewport-fit=cover` remains in place. Blackroot has a same-origin standalone manifest, an existing artwork touch icon, and iOS standalone status-bar metadata. Both orientations remain available. The SaveSystem key stays `orc-village-v1`.
- Mobile canvas bounds follow the unzoomed visual viewport within the layout viewport. Safe-area insets constrain the HUD and touch targets. The earlier transient height-collapse guard still applies. Phaser uses CSS pixels at all device pixel ratios, refreshes its input bounds after a mobile viewport move, and retains its existing camera and desktop layout rules.
- Rotation, viewport resize and scroll, page show, and return to the foreground trigger remeasurement. Fixed and floating thumb controls use the same clear area. The effective geometry may move or shrink controls on compact screens. The saved positions, handedness, size, opacity, and dead-zone settings remain in their existing profiles.
- Survival stats, the character portrait, consumable buttons, and quest card have dedicated space. The mobile Bag opens the inventory tab. The existing inventory unlock and village-only shortcuts still determine which navigation buttons appear.

## iPhone preview check

1. Open the branch preview in Safari. Check portrait and both landscape orientations, then use Share → Add to Home Screen and repeat from the Home Screen icon. If testing a changed install, remove only the old **preview** icon before adding it again.
2. Look at the game canvas edge with the sensor housing on each side. If the dark strip persists, use Safari Web Inspector on that Home Screen session to compare the following values and record a screenshot. Capture the same values in regular Safari.

   ```js
   const canvas = document.querySelector('#game canvas').getBoundingClientRect();
   const hud = getComputedStyle(document.querySelector('.orc-readable-hud'));
   ({
     standalone: navigator.standalone || matchMedia('(display-mode: standalone)').matches,
     layout: [innerWidth, innerHeight],
     visual: [visualViewport.width, visualViewport.height, visualViewport.offsetLeft, visualViewport.offsetTop, visualViewport.scale],
     canvas: [canvas.left, canvas.top, canvas.width, canvas.height],
     insets: [hud.paddingTop, hud.paddingRight, hud.paddingBottom, hud.paddingLeft],
     dpr: devicePixelRatio
   });
   ```

3. Try both joystick modes, both handedness settings, and a customized control layout. Test Eat, Drink, the portrait, Bag, and the contextual action. Background the app mid-gesture, reopen it, and check that movement and action have stopped. Rotate again and verify the saved layout.

The Chromium regression simulates standalone detection, safe areas, visual viewport offsets, hidden/visible lifecycle events, and compact and expanded screens. Safari browser and physical Home Screen verification are separate device checks. Preview storage is scoped to the preview origin. Use a test save there.
