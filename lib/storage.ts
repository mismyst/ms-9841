import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

/**
 * Request camera permissions
 */
export async function requestCameraPermission(): Promise<boolean> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  return status === 'granted';
}

/**
 * Request media library permissions
 */
export async function requestMediaLibraryPermission(): Promise<boolean> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  return status === 'granted';
}

/**
 * Launch camera to take a photo
 */
export async function takePhoto(): Promise<ImagePicker.ImagePickerAsset | null> {
  try {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      throw new Error('Camera permission denied');
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7, // Compress to reduce file size
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    return result.assets[0];
  } catch (error) {
    console.error('Error taking photo:', error);
    throw error;
  }
}

/**
 * Pick an image from gallery
 */
export async function pickImageFromGallery(): Promise<ImagePicker.ImagePickerAsset | null> {
  try {
    const hasPermission = await requestMediaLibraryPermission();
    if (!hasPermission) {
      throw new Error('Media library permission denied');
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7, // Compress to reduce file size
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }

    return result.assets[0];
  } catch (error) {
    console.error('Error picking image:', error);
    throw error;
  }
}

/**
 * Upload proof image to Supabase Storage
 * @param userId - The ID of the user uploading the proof
 * @param taskId - The ID of the task the proof is for
 * @param imageUri - The local URI of the image to upload
 * @returns The public URL of the uploaded image
 */
export async function uploadProofImage(
  userId: string,
  taskId: string,
  imageUri: string
): Promise<string> {
  try {
    // Generate unique filename
    const timestamp = Date.now();
    const fileName = `${userId}/${taskId}/${timestamp}.jpg`;

    // Use FormData for React Native native builds (content:// and file:// URIs)
    // fetch().blob() does NOT work on Android content:// URIs in Expo builds
    const formData = new FormData();
    formData.append('file', {
      uri: imageUri,
      name: `${timestamp}.jpg`,
      type: 'image/jpeg',
    } as any);

    console.log('Uploading proof image via FormData:', { fileName });

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from('task-proofs')
      .upload(fileName, formData as any, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (error) {
      console.error('Upload error:', error);
      throw error;
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from('task-proofs')
      .getPublicUrl(fileName);

    console.log('Upload successful:', publicUrlData.publicUrl);

    return publicUrlData.publicUrl;
  } catch (error) {
    console.error('Error uploading proof image:', error);
    throw error;
  }
}

/**
 * Delete proof image from Supabase Storage (for resubmission)
 * @param proofUrl - The public URL of the proof image to delete
 */
export async function deleteProofImage(proofUrl: string): Promise<void> {
  try {
    // Extract file path from public URL
    const urlParts = proofUrl.split('/task-proofs/');
    if (urlParts.length < 2) {
      throw new Error('Invalid proof URL');
    }
    const filePath = urlParts[1];

    const { error } = await supabase.storage
      .from('task-proofs')
      .remove([filePath]);

    if (error) {
      console.error('Delete error:', error);
      throw error;
    }

    console.log('Proof image deleted:', filePath);
  } catch (error) {
    console.error('Error deleting proof image:', error);
    throw error;
  }
}

/**
 * Submit proof for a task
 * @param taskId - The ID of the task
 * @param proofUrl - The public URL of the uploaded proof image
 * @param description - Optional description from the helper
 */
export async function submitTaskProof(
  taskId: string,
  proofUrl: string,
  description?: string
): Promise<void> {
  try {
    console.log('📝 submitTaskProof called with:');
    console.log('  - taskId:', taskId);
    console.log('  - proofUrl length:', proofUrl.length);
    console.log('  - description:', description || '(none)');

    const updateData = {
      proof_url: proofUrl,
      proof_submitted_at: new Date().toISOString(),
      proof_status: 'pending_review',
      proof_description: description || null,
      rejection_reason: null, // Clear any previous rejection reason
    };

    console.log('📤 Updating database with:', updateData);

    const { error, data } = await supabase
      .from('tasks')
      .update(updateData)
      .eq('id', taskId)
      .select(); // Add select to get returned data

    if (error) {
      console.error('❌ Database update error:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      console.error('Error details:', error.details);
      throw error;
    }

    console.log('✅ Database update successful!');
    console.log('Updated task data:', data);
    console.log('Proof submitted successfully for task:', taskId);
  } catch (error) {
    console.error('❌ Error in submitTaskProof:', error);
    throw error;
  }
}

/**
 * Approve task proof using RPC function
 * @param taskId - The ID of the task
 */
export async function approveTaskProof(taskId: string): Promise<any> {
  try {
    console.log('🔧 approveTaskProof called with taskId:', taskId);
    
    const { data, error } = await supabase.rpc('approve_task_proof', {
      task_id_param: taskId,
    });

    if (error) {
      console.error('❌ RPC error approving proof:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      console.error('Error details:', error.details);
      console.error('Error hint:', error.hint);
      throw error;
    }

    console.log('✅ Proof approved successfully!');
    console.log('RPC response data:', data);
    return data;
  } catch (error) {
    console.error('❌ Exception in approveTaskProof:', error);
    throw error;
  }
}

/**
 * Reject task proof with reason
 * @param taskId - The ID of the task
 * @param rejectionReason - The reason for rejection
 */
export async function rejectTaskProof(
  taskId: string,
  rejectionReason: string
): Promise<any> {
  try {
    console.log('🔧 rejectTaskProof called with:', { taskId, rejectionReason });
    
    const { data, error } = await supabase.rpc('reject_task_proof', {
      task_id_param: taskId,
      rejection_reason_param: rejectionReason,
    });

    if (error) {
      console.error('❌ RPC error rejecting proof:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      console.error('Error details:', error.details);
      throw error;
    }

    console.log('✅ Proof rejected successfully!');
    console.log('RPC response data:', data);
    return data;
  } catch (error) {
    console.error('❌ Exception in rejectTaskProof:', error);
    throw error;
  }
}
