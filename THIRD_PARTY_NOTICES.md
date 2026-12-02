# Third-party notices

Spotter includes or uses the following:

| What | Used for | License |
|---|---|---|
| [ZXing for JavaScript](https://github.com/zxing-js/library) 0.21.3 (`android/assets/zxing.min.js`) | Reading food and pre-workout barcodes in the Android app | Apache License 2.0 |
| [Open Food Facts](https://world.openfoodfacts.org) | Looking up products by barcode | Database: Open Database License (ODbL) |
| [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans), built into `app/css/fonts.css` | App typography | SIL Open Font License 1.1 |

Brand and product names (Basic-Fit, Redcon1, Ghost, Cellucor and others) are trademarks of their owners.
Spotter isn't affiliated with or endorsed by any of them. Caffeine amounts come from each product's label.

## MuscleMap (body drawing)

The front and back body drawings in the muscle map come from [MuscleMap](https://github.com/melihcolpan/MuscleMap) by Melih Colpan, converted from Swift to JavaScript by `tools/musclemap_convert.py` into `app/musclemap.js`. Spotter adds its own colours, heat levels, strength view and zoom panel.

```
MIT License

Copyright (c) 2026 Melih Colpan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

MuscleMap's muscle naming matches [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) by Hicham El Bsi (MIT License), which it may build on. Credited here as well.

## Photos

The gym photos in `app/img` are from [Unsplash](https://unsplash.com), used under the Unsplash License. See `app/img/CREDITS.md`.
