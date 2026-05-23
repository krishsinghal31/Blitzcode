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

module.exports = {
  uploadSubmissionCode
};
