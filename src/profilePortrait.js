let modelPromise;

function faceModel() {
  modelPromise ??= (async () => {
    const [tf, blazeface] = await Promise.all([
      import('@tensorflow/tfjs-core'),
      import('@tensorflow-models/blazeface'),
      import('@tensorflow/tfjs-backend-cpu')
    ]);
    await tf.setBackend('cpu');
    await tf.ready();
    return blazeface.load({
      modelUrl: `${import.meta.env.BASE_URL}models/blazeface/model.json`,
      maxFaces: 6,
      scoreThreshold: 0.65
    });
  })().catch(() => {
    modelPromise = null;
    throw new Error('Photo checking couldn’t start. Reload the page and try again.');
  });
  return modelPromise;
}

export async function preparePortrait(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('Choose a JPEG, PNG or WebP photo under 12 MB.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    try {
      await image.decode();
    } catch {
      throw new Error('This photo couldn’t be opened. Try another JPEG, PNG or WebP file.');
    }
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 640 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    context.fillStyle = '#141518';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const model = await faceModel();
    const faces = await model.estimateFaces(canvas, false);
    if (faces.length !== 1) {
      throw new Error('Choose a clear professional photo with exactly one face.');
    }
    const photo = canvas.toDataURL('image/jpeg', 0.77);
    if (photo.length > 220000) throw new Error('Choose a smaller or less detailed photo.');
    return photo;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
