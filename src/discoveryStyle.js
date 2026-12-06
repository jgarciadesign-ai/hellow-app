// Keep the provider's geometries, filters, widths and label placement.
const palettes = {
  day: {
    land: '#eceee9', building: '#f8f7f3', footprintEdge: '#d9dbd6', extrusion: '#eeede8',
    park: '#d4e2cc', wood: '#c8dbc4', water: '#b8d8e8', pier: '#e4e6df',
    minorRoad: '#ffffff', majorRoad: '#e5e6e3', roadEdge: '#cdd0ce', label: '#42484b', halo: '#f5f6f2'
  },
  night: {
    land: '#25292d', building: '#353b40', footprintEdge: '#424951', extrusion: '#5d656d',
    park: '#303f37', wood: '#35473c', water: '#253f51', pier: '#353b40',
    minorRoad: '#565d63', majorRoad: '#687078', roadEdge: '#41484e', label: '#e1e4e4', halo: '#272d32'
  }
};

const quietLand = /^(landuse-|landcover-(sand|glacier|ice))/;
const removeDecoration = /^(road_oneway|highway-shield|road_shield|airport|label_other|boundary_|railway|cablecar)/;

export function discoveryStyle(daylight, style) {
  const palette = daylight ? palettes.day : palettes.night;
  const layers = style.layers.flatMap(layer => {
    const { id, type, 'source-layer': source } = layer;
    if (source === 'poi' || removeDecoration.test(id) || quietLand.test(id)) return [];
    const paint = { ...layer.paint };
    if (type === 'background') paint['background-color'] = palette.land;
    if (type === 'fill') {
      if (source === 'building') {
        paint['fill-color'] = palette.building;
        paint['fill-outline-color'] = palette.footprintEdge;
      }
      if (source === 'park' || id === 'landcover-grass') paint['fill-color'] = palette.park;
      if (id === 'landcover-wood') paint['fill-color'] = palette.wood;
      if (source === 'water') paint['fill-color'] = palette.water;
      if (source === 'transportation' || source === 'aeroway') paint['fill-color'] = palette.pier;
    }
    if (type === 'line') {
      if (source === 'waterway') paint['line-color'] = palette.water;
      if (source === 'transportation' || source === 'aeroway') {
        paint['line-color'] = id.includes('casing') ? palette.roadEdge
          : /motorway|trunk|primary/.test(id) ? palette.majorRoad : palette.minorRoad;
      }
    }
    if (type === 'symbol') {
      paint['text-color'] = palette.label;
      paint['text-halo-color'] = palette.halo;
    }
    return [{ ...layer, paint }];
  });
  return { ...style, name: 'HELLOW Discovery', layers };
}

export function buildingColor(daylight) {
  return (daylight ? palettes.day : palettes.night).extrusion;
}
