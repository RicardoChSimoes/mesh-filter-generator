# Mesh Filter Generator

Browser app to design parametric dust / air filters for 3D printing.

## Features

- **Size**: width, length, mesh thickness (mm)
- **Mesh**: square grid, honeycomb, or round holes — hole size and wall/strut width
- **Open area %**: estimated from the repeating cell pattern
- **Frame**: optional rim with adjustable height and wall; mesh vertical position (top = mesh sits high in the frame for bed-first printing)
- **Ribs**: count (evenly spaced across width), width, height
- **STL export**: binary STL download
- **Bed split**: tile the filter to fit your printer bed; export all parts

## Run locally

```bash
npm install
npm run dev
```

Open the URL shown in the terminal (usually http://localhost:5173).

## Build for static hosting

```bash
npm run build
npm run preview
```

Output is in `dist/`.

## Print orientation

Place the **frame on the build plate**. With **mesh height in frame** at the top, the mesh occupies the upper part of the frame pocket so the perforated layer is printed above the frame walls.