const sharp = require('sharp');
const path = require('path');

const inputImagePath = path.join(__dirname, 'apps/web/public/icon-chatgpt-v2.png');
const outputDir = path.join(__dirname, 'apps/web/public');

async function resizeImage() {
  try {
    await sharp(inputImagePath)
      .resize(192, 192)
      .toFile(path.join(outputDir, 'icon-192x192.png'));
    
    await sharp(inputImagePath)
      .resize(512, 512)
      .toFile(path.join(outputDir, 'icon-512x512.png'));
    
    console.log('Icons generated successfully.');
  } catch (error) {
    console.error('Error generating icons:', error);
  }
}

resizeImage();
