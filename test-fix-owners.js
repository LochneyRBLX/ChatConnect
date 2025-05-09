// Test script to check and fix room ownership issues
// To run: npx tsx test-fix-owners.js

import { storage } from './server/storage.js';

async function fixAllRoomOwnerships() {
  try {
    console.log("SCRIPT: Checking all rooms for ownership issues...");
    
    // Get all rooms 
    const allRooms = await storage.getAllRooms();
    
    if (!allRooms || allRooms.length === 0) {
      console.log("SCRIPT: No rooms found");
      return;
    }
    
    console.log(`SCRIPT: Found ${allRooms.length} rooms to check`);
    
    // Go through each room and ensure creator has owner rights
    for (const room of allRooms) {
      console.log(`SCRIPT: Processing room ${room.id} (${room.name})`);
      console.log(`SCRIPT: Room was created by user ID ${room.createdBy}`);
      
      // Get all room members
      const members = await storage.getAllRoomMembers(room.id);
      console.log(`SCRIPT: Room has ${members.length} members`);
      
      // Find the creator's member record
      const creatorMember = members.find(m => m.userId === room.createdBy);
      
      if (creatorMember) {
        console.log(`SCRIPT: Creator is a member, current permissions: isOwner=${creatorMember.isOwner}, isModerator=${creatorMember.isModerator}`);
        
        // Update the creator to have owner permissions
        console.log(`SCRIPT: Setting user ${room.createdBy} as owner of room ${room.id}`);
        await storage.updateRoomMember(room.id, room.createdBy, {
          isOwner: true,
          isModerator: true
        });
        
        // Verify the update worked
        const updatedMembers = await storage.getAllRoomMembers(room.id);
        const updatedCreator = updatedMembers.find(m => m.userId === room.createdBy);
        
        if (updatedCreator) {
          console.log(`SCRIPT: After update - Creator permissions: isOwner=${updatedCreator.isOwner}, isModerator=${updatedCreator.isModerator}`);
        } else {
          console.log(`SCRIPT: ERROR - Creator not found in members after update!`);
        }
      } else {
        console.log(`SCRIPT: Creator (user ${room.createdBy}) is not a member of room ${room.id}`);
        console.log(`SCRIPT: Adding creator as inactive member with owner permissions`);
        
        // Add the creator as a member with owner permissions
        await storage.addUserToRoom({
          roomId: room.id,
          userId: room.createdBy,
          isActive: false,
          isOwner: true,
          isModerator: true,
          isBanned: false
        });
        
        // Verify the add worked
        const updatedMembers = await storage.getAllRoomMembers(room.id);
        const updatedCreator = updatedMembers.find(m => m.userId === room.createdBy);
        
        if (updatedCreator) {
          console.log(`SCRIPT: Creator added successfully with permissions: isOwner=${updatedCreator.isOwner}, isModerator=${updatedCreator.isModerator}`);
        } else {
          console.log(`SCRIPT: ERROR - Failed to add creator as member!`);
        }
      }
    }
    
    console.log("SCRIPT: Room ownership fix complete");
  } catch (error) {
    console.error("SCRIPT ERROR:", error);
  }
}

// Run the fix immediately
fixAllRoomOwnerships().then(() => {
  console.log("SCRIPT: Finished");
  process.exit(0);
}).catch(error => {
  console.error("SCRIPT FATAL ERROR:", error);
  process.exit(1);
});