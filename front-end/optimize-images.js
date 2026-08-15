#!/usr/bin/env node

import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join(__dirname, 'src', 'assets');

async function optimizeImages() {
  console.log('🖼️ Starting image optimization...');
  
  const files = fs.readdirSync(assetsDir).filter(f => /\.(jpg|jpeg|png)$/.test(f));
  
  for (const file of files) {
    const filePath = path.join(assetsDir, file);
    const ext = path.extname(file).toLowerCase();
    
    try {
      if (ext === '.jpg' || ext === '.jpeg') {
        // Compress JPG
        await sharp(filePath)
          .jpeg({ quality: 75, progressive: true })
          .toFile(filePath + '.tmp');
        fs.renameSync(filePath + '.tmp', filePath);
        console.log(`✓ ${file} compressed`);
      } else if (ext === '.png') {
        // Compress PNG
        await sharp(filePath)
          .png({ compressionLevel: 9 })
          .toFile(filePath + '.tmp');
        fs.renameSync(filePath + '.tmp', filePath);
        console.log(`✓ ${file} compressed`);
      }
    } catch (err) {
      console.error(`✗ Failed to optimize ${file}:`, err.message);
    }
  }
  
  console.log('✅ Image optimization complete!');
}

optimizeImages().catch(console.error);
