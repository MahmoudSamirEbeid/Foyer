"""Foyer artwork tools: fetch openly licensed or personally licensed artwork and metadata, turn it into
TV-ready images (1920x1080 UI plane), and write Foyer content packs (format foyer-pack/1).

Modules
  net       HTTP with one generic User-Agent, pacing, retries, size limits and a download cache
  keys      reads keys.env; values go only to the HTTP call of the service they belong to
  imaging   pure image functions: crops, fitting, baked-glass plates, luminance grid, wall and ink colours
  credits   licence names, attribution lines and the on-screen credits list
  packjs    writes pack.js and checks that every referenced key and file exists
  monogram  Foyer-drawn app tiles (no brand colours, shapes or typefaces)
  commons, museums, blender      openly licensed sources (public demo pack and private packs)
  tmdb, sgdb, steam, itunes, feeds  sources for a private pack only
"""
