CLEAN FREAKS – IMAGE / MAP FIX

This update replaces the generated raster service-area graphic and its floating HTML suburb labels with a single responsive SVG illustration. The suburb names are part of the SVG itself, so they cannot disappear behind CSS stacking layers or drift out of position at different screen sizes.

The homepage map now loads:
  assets/clean-freaks-service-area-map.svg

The hero image keeps its own natural aspect ratio so the branded image is not cropped to fit an unrelated fixed-height box.

No Supabase changes or Edge Function redeployment are required for these visual fixes.

NOTE: The service-area illustration is a branded schematic, not a navigation map or a geographically precise street map. Confirm the service suburbs with the business before publishing.
