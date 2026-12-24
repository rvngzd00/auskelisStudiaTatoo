// Original line drawings in a centred 200-unit square. Generate static, standalone files.
import { writeFileSync } from "node:fs";
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
const path = (d, weight = 1.8, fill = "none") =>
  '<path d="' + d + '" stroke-width="' + weight + '" fill="' + fill + '"/>';
const solid = (d) => path(d, 1, "currentColor");
const fine = (d) => path(d, 0.85);
const circle = (x, y, r, dot = false) =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" fill="' +
  (dot ? "currentColor" : "none") +
  '"/>';
const group = (tf, s) => '<g transform="' + tf + '">' + s + "</g>";
const at = (x, y, s, k = 1) =>
  group("translate(" + x + " " + y + ") scale(" + k + ")", s);
const radial = (n, s) =>
  repeat(n, (i) => group("rotate(" + (360 * i) / n + ")", s));
const mirror = (s) => s + group("scale(-1 1)", s);
const star = solid("M0-12 Q1-1 8 0 Q1 1 0 12 Q-1 1-8 0 Q-1-1 0-12");
const leaf =
  path("M0 0Q-25-24 0-48Q19-25 0 0Z") +
  fine("M0 0Q-4-25 0-48M-1-12L8-26M-2-22L-9-33M-2-28L5-37");
const radiance = (n, a, b) =>
  repeat(n, (i) =>
    group(
      "rotate(" + (360 * i) / n + ")",
      fine("M0 " + a + "V" + (b - (i % 2) * 9)),
    ),
  );
const petals = radial(
  6,
  path("M0 0C-34-31 0-61 0-44C7-56 30-29 0 0Z") +
    fine("M0-4Q-9-17-7-28M1-7L5-26M0-10V-35"),
);
const motifs = {
  fern: group(
    "rotate(20)",
    path("M0 91Q-25 0 0-77") +
      repeat(11, (i) =>
        at(
          -11 + Math.pow(i - 6, 2) * 0.28,
          56 - 12 * i,
          mirror(solid("M0 0Q18 0 40-28Q16-30 0 0")),
          1.2 - i * 0.09,
        ),
      ) +
      at(0, -62, leaf, 0.6),
  ),
  lotus:
    mirror(
      path(
        "M0 43Q-46-27 0-82Q42-27 0 43M0 43Q-70 30-75-22Q-42-25-17 1M-53-20Q-58-42-44-57L-19-30",
      ) +
        fine("M0 43Q-28-28 0-82M-2 42L-65-17M-7 54Q-45 65-80 32Q-50 47-29 43") +
        solid("M-16 31Q-51 26-67-11Z"),
    ) + at(0, 68, star),
  rose:
    at(
      0,
      -32,
      petals +
        group("rotate(30) scale(.67)", petals) +
        circle(0, 0, 9) +
        solid("M0-6A6 6 0 1 1-4 5L2-1Z"),
    ) +
    path("M0 13Q-18 51 9 89M-5 50L-42 31M-3 62L34 45") +
    at(-23, 40, group("rotate(-52)", leaf)) +
    at(16, 54, group("rotate(45)", leaf)),
  iris:
    path(
      "M-16 90Q4 35 0-10C-36-40-14-67 0-83C28-72 26-34 0-10M0-8Q19-65 68-48Q41-7 0-8C44-10 53 5 41 24Q14 32 0-8Q-28 30-63 7Q-52-19 0-8Q-62-8-69-58Q-25-58 0-8",
    ) +
    fine("M0-11Q15-41 0-72M5-6L35 17M-5-7L-46 6M-52-46L-5-12M6-12L57-45") +
    solid("M-9 68Q21 60 41 32Q30 69-9 68M-7 79Q-37 57-40 20Z"),
  laurel:
    mirror(
      path("M14 85Q-96 35-45-67") +
        repeat(6, (i) =>
          at(
            -56 + Math.pow(i - 3.5, 2) * 3,
            64 - i * 23,
            group("rotate(" + (-62 + i * 9) + ")", leaf),
            0.75,
          ),
        ) +
        repeat(5, (i) =>
          at(
            -53 + Math.pow(i - 3, 2) * 3,
            56 - i * 23,
            group("rotate(34)", solid("M0 0Q-6-21 0-38Q14-16 0 0")),
            0.82,
          ),
        ),
    ) + at(0, -23, star, 2),
  swallow:
    solid(
      "M-85-60Q-23-40 9-5Q28-22 46-13L74-9L45-2Q37 17 2 20L-72 68L-38 28L-83 35L-26 6Q-61-6-85-60",
    ) +
    path("M-4-8Q11-60 77-78Q44-51 30-12M6-12Q16-40 59-66M17-15L43-46") +
    '<path stroke="white" fill="none" d="M-65-40L-13-3M-49-19L-21-3M-18 10Q6 21 34-3M33-9h3"/>',
  dragonfly:
    mirror(
      path("M0-20Q-80-90-88-46Q-89-22 0-15Q-69-13-72 16Q-60 44 0-6") +
        fine(
          "M-5-19L-80-45M-8-15L-70-31M-5-11L-65 15M-31-30L-52-49M-43-24L-62-37M-37 3L-51 17M-20-5L-43-4",
        ) +
        circle(5, -33, 4),
    ) +
    solid("M0-30Q15-19 0 84Q-15-19 0-30") +
    at(0, -61, star),
  whale:
    path(
      "M-88 4C-72-27-48-33-4-18Q50 2 55-32Q34-46 40-68L60-48L88-58Q86-37 66-33Q63 43 2 39Q-70 42-88 4Z",
    ) +
    solid("M-8 7Q24 11 43 62Q3 45-8 7") +
    circle(-45, 0, 2, true) +
    repeat(5, (i) =>
      fine("M-83 5Q-55 " + (9 + i * 7) + " -12 " + (6 + i * 7)),
    ) +
    circle(-40, -49, 5) +
    circle(-33, -68, 2),
  fox: mirror(
    path(
      "M0 78L-26 52L-70 19L-54-16L-67-78L-19-42L0-46M-54-16L-19-42L0 4L-26 52M-70 19L-26 20L-54-16M-26 20L0 78",
    ) + solid("M-59-62L-29-40L-48-32ZM-40 0L-13 12Q-22 24-40 0M0 74L-10 58H0Z"),
  ),
  crane:
    path(
      "M-78-7L-48-14Q-31-22-21 7Q-12 30 30 12L75 0L44 24L-59 70M29 26L-47 79M-78-7L-43-6Q-39-5-35 15Q-26 43 20 29",
    ) +
    solid("M-14 16Q-26-35 32-87L16-44L49-69L26-33L58-47L29-10L63-18L23 10Z") +
    circle(-43, -11, 1.7, true),
  luna:
    solid("M30-74A78 78 0 1 0 71 33A67 67 0 0 1 30-74") +
    at(24, -20, star, 2.1) +
    at(59, -40, star, 0.8) +
    at(54, 0, star, 0.65) +
    circle(4, -51, 2),
  eclipse:
    circle(0, 0, 44) +
    circle(0, 0, 53) +
    radiance(48, 57, 84) +
    solid("M-6-43A44 44 0 0 0-6 43Q-47 0-6-43") +
    at(9, 0, star, 2),
  saturn:
    group(
      "rotate(-25)",
      path(
        "M-53-9A54 54 0 0 1 53-9M50 19A54 54 0 0 1-50 19M-53-9C-180 25 180 25 53-9M-55-3C-111 11 111 11 55-3",
      ) +
        fine("M-45-15Q0-3 45-15M-38-31Q5-20 38-31M-36 29Q0 41 36 29") +
        solid("M-46 21Q-17 52 24 48Q-20 70-46 21"),
    ) +
    at(-41, -58, star) +
    at(60, 47, star, 1.4),
  comet: group(
    "rotate(34)",
    at(0, 42, star, 3.8) +
      fine("M-24 31L-20-49M24 28L17-27M-10 13L-7-88M7 16L8-64") +
      circle(24, -40, 2, true) +
      at(-24, -62, star, 0.7),
  ),
  phases: group(
    "rotate(24)",
    circle(0, 0, 21) +
      radiance(20, 25, 34) +
      radial(
        2,
        solid("M-13 37A16 16 0 1 0 13 37Q0 51-13 37") +
          circle(0, 78, 6) +
          fine("M0 60V69"),
      ),
  ),
  mandala:
    radial(
      12,
      at(0, -25, leaf, 1.06) +
        solid("M0-12L-7-34L0-58L7-34Z") +
        circle(0, -84, 2, true),
    ) +
    circle(0, 0, 12) +
    circle(0, 0, 5, true),
  lace:
    mirror(
      path(
        "M0-81Q-27-27-72-12Q-14 7 0 79M0-52L-41-11L0 45M-72-12Q-73 33-15 58M-41-11Q-19-5-12-36",
      ) +
        circle(-58, 24, 4) +
        circle(-50, 44, 2, true),
    ) +
    at(0, -9, star, 2.7) +
    circle(0, 84, 3, true),
  compass:
    circle(0, 0, 56) +
    circle(0, 0, 49) +
    radial(
      4,
      path("M-10-10L0-89L10-10Z") +
        solid("M0-89L10-10H0Z") +
        fine("M10-10L45-45"),
    ) +
    circle(0, 0, 6),
  knot:
    radial(
      3,
      path("M0-83C-95-24 93 89 58-2C42-40-55-39-58 8") +
        fine("M0-75C-65-27 70 76 52 0C39-32-53-35-52 8"),
    ) + circle(0, 0, 13),
  pendant:
    mirror(
      path("M0 81L-39 4L0-51L-20 4Z M-39 4H0M-52-10L-40-55L0-75") +
        fine("M-46 20V52M-60-6V23") +
        circle(-46, 57, 3, true) +
        circle(-60, 28, 2),
    ) + at(0, 2, star, 1.8),
  rosette:
    radial(
      8,
      path("M0-19Q-43-35 0-82Q43-35 0-19") +
        fine("M0-28Q-23-40 0-73Q23-40 0-28") +
        at(0, -48, star),
    ) + circle(0, 0, 13),
  peaks:
    path(
      "M-90 42L-50-8L-35 6L1-56L36 2L50-16L90 42ZM-35 6L-56 42M36 2L61 42M-25-10L-7-23L3-11L10-26L26-14",
    ) +
    solid("M1-56L-7-23L3-11L-24 42H-55Z") +
    circle(52, -49, 18) +
    fine("M-49 57H49M-24 68H24"),
  pine:
    repeat(7, (i) =>
      at(
        0,
        -80 + i * 16,
        mirror(solid("M0 0L-53 40L-34 36L-48 53L0 32Z")),
        0.35 + i * 0.13,
      ),
    ) +
    path("M0-62V86") +
    circle(0, -19, 54),
  dunes:
    circle(0, 0, 79) +
    circle(18, -29, 22, true) +
    path(
      "M-78 3Q-35-25 10 5Q44 29 77-13M-73 23Q-40 6-7 6Q20 4 46 37L62 47M-54 57Q-25 23 43 29",
    ) +
    repeat(6, (i) =>
      fine(
        "M" +
          (-48 + i * 9) +
          " " +
          (60 + i * 2) +
          "Q-3 " +
          (13 + i * 5) +
          " 52 " +
          (37 + i * 3),
      ),
    ),
  cascade:
    path(
      "M-54-67L-13-34L22-65L57-35V34L0 87L-54 34ZM-54-10L-13-34L12-9L57-35",
    ) +
    repeat(7, (i) => fine("M" + (-27 + 8 * i) + "-14q-4 30 3 43t-2 28")) +
    at(-9, -62, star),
  shell:
    path(
      "M0 71C-128-5-67-56-50-42Q-36-72-19-57Q0-81 19-57Q36-72 50-42C67-56 128-5 0 71Z",
    ) +
    mirror(
      path("M0 71Q-75-10-50-42M0 71Q-38-28-19-57") +
        fine("M0 71Q-98-13-66-36M0 71Q-54-27-35-50M0 71L-8-55"),
    ) +
    circle(0, 76, 6),
  eye:
    path("M-86 0Q0-80 86 0Q0 80-86 0Z") +
    circle(0, 0, 34) +
    circle(0, 0, 18, true) +
    radiance(28, 20, 32) +
    mirror(
      fine(
        "M-18-48L-25-69M-42-37L-53-55M-66-25L-74-35M-20 49L-28 64M-48 36L-55 51",
      ),
    ) +
    at(0, 63, star) +
    at(0, -62, star),
  heart:
    group(
      "rotate(-12)",
      mirror(path("M0 68C-134-29-43-95 0-44") + fine("M0 56Q-94-19-47-51")) +
        solid("M-69 1L58 0L51-7L88 0L51 9L58 2Z"),
    ) + at(52, -64, star),
  key: group(
    "rotate(37)",
    circle(0, -46, 35) +
      at(0, -46, star, 2) +
      path("M-5-11V83H6V75H25V62H16V55H25V43H6V-11M-11 0H11M-11 7H11"),
  ),
  blade:
    mirror(
      path("M0 87L-14 39V-27H-44L-49-37L-6-34V-72H0") +
        solid("M0 85L-8 37V-23H0Z"),
    ) +
    circle(0, -80, 9) +
    repeat(5, (i) => fine("M-6 " + (-69 + i * 7) + "l12 6")) +
    at(-36, 8, star) +
    at(29, 36, star, 0.6),
  flame:
    solid(
      "M0 86Q-77 43-42-28Q-38 1-18 11Q-41-23 9-91Q5-52 37-19Q67 17 39 61Q47 15 14-7Q27 33 0 48Q3 13-21 6Q-3 46-22 48Z",
    ) + fine("M15 82Q72 64 66 8M-53 48Q-78 14-57-14"),
  anchor:
    circle(0, -61, 18) +
    mirror(
      path(
        "M-5-43V49Q-41 40-56 13L-44 10L-78-10L-70 30L-63 20Q-42 62 0 81M0-28H-34V-20H0",
      ) + solid("M0 56Q-26 51-36 41L0 73Z"),
    ),
};
for (const [id, body] of Object.entries(motifs))
  writeFileSync(
    "public/assets/flash-art/" + id + ".svg",
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" stroke="currentColor" color="#151311" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.5">' +
      body +
      "</svg>",
  );
