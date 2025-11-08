import dotenv from 'dotenv';
import { sendProjectMemberAddedEmail, sendTaskAssignedEmail } from './src/services/emailService.js';

dotenv.config();

console.log('🧪 Testing Email Configuration...\n');

// Test 1: Project Member Added Email
console.log('📧 Test 1: Sending Project Member Added Email...');
sendProjectMemberAddedEmail({
  memberEmail: process.env.TEST_EMAIL || 'test@example.com',
  memberName: 'John Doe',
  projectTitle: 'Test Project',
  addedByName: 'Admin User',
})
  .then((result) => {
    if (result.success) {
      console.log('✅ Project member email test passed!');
      if (result.mock) {
        console.log('⚠️  Email was mocked (no SMTP configured)');
      } else {
        console.log('📬 Email sent successfully! Message ID:', result.messageId);
      }
    } else {
      console.log('❌ Project member email test failed:', result.error);
    }
  })
  .catch((err) => {
    console.error('❌ Error:', err);
  });

// Test 2: Task Assigned Email
setTimeout(() => {
  console.log('\n📧 Test 2: Sending Task Assigned Email...');
  sendTaskAssignedEmail({
    memberEmail: process.env.TEST_EMAIL || 'test@example.com',
    memberName: 'Jane Smith',
    taskTitle: 'Complete Feature Implementation',
    taskDescription: 'Implement the new notification system with email support',
    taskDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    projectTitle: 'Test Project',
    assignedByName: 'Admin User',
  })
    .then((result) => {
      if (result.success) {
        console.log('✅ Task assigned email test passed!');
        if (result.mock) {
          console.log('⚠️  Email was mocked (no SMTP configured)');
        } else {
          console.log('📬 Email sent successfully! Message ID:', result.messageId);
        }
      } else {
        console.log('❌ Task assigned email test failed:', result.error);
      }
      
      console.log('\n✨ Email tests completed!\n');
      console.log('📝 Notes:');
      console.log('- If emails were mocked, configure EMAIL_USER and EMAIL_PASSWORD in .env');
      console.log('- For Gmail, use an App Password: https://myaccount.google.com/apppasswords');
      console.log('- Check your email inbox for the test messages');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Error:', err);
      process.exit(1);
    });
}, 2000);
