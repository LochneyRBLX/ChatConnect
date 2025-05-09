// Testing the inactive members functionality

async function createTestUsersAndRoom() {
  try {
    // First register a test owner
    const owner = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'roomowner',
        displayName: 'Room Owner',
        password: 'password'
      })
    }).then(res => res.json());
    console.log('Created owner:', owner);
    
    // Create a room
    const room = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Room',
        description: 'Testing inactive members',
      })
    }).then(res => res.json());
    console.log('Created room:', room);
    
    // Create multiple inactive users
    for(let i = 1; i <= 3; i++) {
      // Register the user
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: `inactive${i}`,
          displayName: `Inactive User ${i}`,
          password: 'password'
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to create user inactive${i}`);
      }
      
      const user = await response.json();
      console.log(`Created user ${i}:`, user);
      
      // Join the room
      await fetch(`/api/invite/${room.inviteCode}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      console.log(`User ${i} joined room`);
      
      // Set the user as inactive
      await fetch(`/api/rooms/${room.id}/members/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isActive: false
        })
      });
      console.log(`User ${i} set as inactive`);
    }
    
    // Check current members
    const members = await fetch(`/api/rooms/${room.id}/members`).then(res => res.json());
    console.log('Current room members:', members);
    
    // Verify how many are inactive
    const inactive = members.filter(m => !m.isActive);
    console.log(`There are ${inactive.length} inactive members`);
    
    return { roomId: room.id, ownerUsername: owner.username };
    
  } catch (error) {
    console.error('Error during test:', error);
  }
}

// Execute the test
createTestUsersAndRoom().then(result => {
  if (result) {
    console.log('Test completed successfully!');
    console.log(`Room ID: ${result.roomId}`);
    console.log(`Owner username: ${result.ownerUsername}`);
    console.log('Now log in as the owner and check the admin panel');
  }
});