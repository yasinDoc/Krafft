const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET

function getUploadConfig() {
  if (!cloudName) {
    throw new Error('Missing NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME')
  }

  if (!uploadPreset) {
    throw new Error('Missing NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET')
  }

  return { cloudName, uploadPreset }
}

export async function uploadImageToCloudinary(file: File) {
  const { cloudName: resolvedCloudName, uploadPreset: resolvedUploadPreset } = getUploadConfig()

  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', resolvedUploadPreset)

  const response = await fetch(`https://api.cloudinary.com/v1_1/${resolvedCloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { error?: { message?: string } } | null
    throw new Error(errorBody?.error?.message ?? 'Cloudinary upload failed')
  }

  const data = (await response.json()) as { secure_url?: string }

  if (!data.secure_url) {
    throw new Error('Cloudinary response did not include an image URL')
  }

  return data.secure_url
}
