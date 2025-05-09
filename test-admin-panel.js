// This is a simple script to test the admin panel's display of inactive members

// Step 1: Create users and a room
async function setupTestEnvironment() {
  try {
    // Register first user (will be room owner)
    const owner = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'owner',
        displayName: 'Room Owner',
        password: 'password'
      })
    }).then(res => res.json());
    console.log('Created owner:', owner);

    // Register second user (will be inactive)
    const inactive = await fetch('/api/register', {
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'inactive',
        displayName: 'Inactive User',
        password: 'password'
      })
    }).then(res => res.json());
    console.log('Created inactive user:', inactive);

    // Create a room as owner
    const room = await fetch('/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Room',
        description: 'For testing admin panel',
        createdBy: owner.id
      })
    }).then(res => res.json());
    console.log('Created room:', room);

    // Add inactive user to room but set them as inactive
    await fetch(`/api/invite/${room.inviteCode}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    }).then(res => res.json());
    console.log('Inactive user joined room');

    // Mark user as inactive
    // This happens when user leaves room
    console.log('Setting user as inactive...');

    // Get room members before update
    const membersBefore = await fetch(`/api/rooms/${room.id}/members`).then(res => res.json());
    console.log('Members before update:', membersBefore);

    // Manually update the inactive status
    await fetch(`/api/rooms/${room.id}/members/${inactive.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: false })
    }).then(res => res.json());
    console.log('User marked as inactive');

    // Get room members after update
    const membersAfter = await fetch(`/api/rooms/${room.id}/members`).then(res => res.json());
    console.log('Members after update:', membersAfter);

    // Test admin panel
    console.log('Now open admin panel to check if inactive user is shown');
  } catch (error) {
    console.error('Error during test setup:', error);
  }
}

// Run the test
setupTestEnvironment();