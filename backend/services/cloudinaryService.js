const cloudinary = require('cloudinary').v2;
const zlib = require('zlib');
require('dotenv').config();

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;

if (
  !cloudName || cloudName.includes('REPLACE') ||
  !apiKey || apiKey.includes('REPLACE') ||
  !apiSecret || apiSecret.includes('REPLACE')
) {
  console.warn('[WARN] Cloudinary credentials are not set or contain placeholders. File uploads will fail.');
}

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret
});

/**
 * Compresses source code string using zlib (Gzip) and uploads it to Cloudinary as a raw resource.
 * @param {string} codeContent The raw source code of the user.
 * @param {number|string} problemId The problem ID.
 * @param {number} submissionNo The sequential submission number of the user.
 * @param {string} language The programming language.
 * @returns {Promise<string>} The secure download URL from Cloudinary.
 */
const uploadSubmissionCode = async (codeContent, problemId, submissionNo, language) => {
  try {
    console.log(`[CLOUDINARY] Initiating raw code compression for Problem #${problemId}, Submission #${submissionNo}...`);

    // 1. Determine file extension based on language
    let ext = 'txt';
    const lang = language.toLowerCase();
    if (lang.includes('python') || lang === 'py') ext = 'py';
    else if (lang.includes('cpp') || lang.includes('c++') || lang === 'cpp') ext = 'cpp';
    else if (lang.includes('java')) ext = 'java';
    else if (lang.includes('javascript') || lang === 'js') ext = 'js';

    // 2. Compress the code content using gzip
    const buffer = Buffer.from(codeContent, 'utf-8');
    const compressedBuffer = zlib.gzipSync(buffer);

    // 3. Convert compressed binary to a base64 Data URI
    const base64Data = compressedBuffer.toString('base64');
    const dataUri = `data:application/gzip;base64,${base64Data}`;

    // 4. Construct unique public identifier
    const publicId = `submissions/problem${problemId}_sub${submissionNo}.${ext}.gz`;

    console.log(`[CLOUDINARY] Uploading compressed raw resource: ${publicId}`);

    // 5. Upload to Cloudinary as a raw resource
    const result = await cloudinary.uploader.upload(dataUri, {
      resource_type: 'raw',
      public_id: publicId,
      overwrite: true
    });

    console.log(`[CLOUDINARY] Upload complete. Secure URL: ${result.secure_url}`);
    return result.secure_url;
  } catch (error) {
    console.error('[CLOUDINARY ERROR] Failed to compress and upload user submission raw file:');
    console.error(`Error Type: ${error.name}`);
    console.error(`Message: ${error.message}`);
    console.error(`Arguments - Language: ${language}, Problem: ${problemId}, SubmissionNo: ${submissionNo}`);
    console.error(error.stack);
    throw error;
  }
};

/**
 * Fetches a gzipped file from the given Cloudinary secure URL and decompresses it back to a UTF-8 string.
 * @param {string} url The secure download URL from Cloudinary.
 * @returns {Promise<string>} The decompressed raw source code string.
 */
const downloadAndDecompressCode = async (url) => {
  const axios = require('axios');
  try {
    console.log(`[CLOUDINARY] Initiating authenticated decompression for URL: ${url}`);

    // Parse the public_id from the Cloudinary URL structure
    const urlMatch = url.match(/\/raw\/upload\/v\d+\/(.+)$/);
    if (!urlMatch) {
      throw new Error('Malformed Cloudinary URL structure. Could not extract resource public ID.');
    }
    const publicId = urlMatch[1];

    // Generate a secure signed URL to bypass any raw delivery restrictions
    const signedUrl = cloudinary.utils.private_download_url(publicId, '', {
      resource_type: 'raw',
      type: 'upload',
      expires_at: Math.floor(Date.now() / 1000) + 3600 // expires in 1 hour
    });

    const response = await axios.get(signedUrl, { responseType: 'arraybuffer' });
    const buffer = Buffer.from(response.data);
    const decompressed = zlib.gunzipSync(buffer).toString('utf-8');
    return decompressed;
  } catch (error) {
    console.error(`[CLOUDINARY ERROR] Failed to download/decompress code from URL: ${url}`, error.message);
    throw error;
  }
};

module.exports = {
  uploadSubmissionCode,
  downloadAndDecompressCode
};
