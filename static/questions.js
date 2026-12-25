// Practice questions, copied from the live site.
// msg = what the person sees, isScam = the right answer, why = shown after they answer.
const TRACKS = {
  "Seniors & Families": {
    pre: [
      { msg: "Text message: 'FINAL NOTICE: E-ZPass unpaid toll $6.99. Pay within 24 hrs at bit.ly/ez-pay-now or face DMV suspension.'", isScam: true, why: "Urgent 24-hour threat + shortened bit.ly link + small fee lure." },
      { msg: "Phone call: 'This is Bank Fraud Prevention. Read me the 6-digit code we just texted you so I can cancel a $2,400 wire.'", isScam: true, why: "Real banks NEVER ask you to read back a 6-digit verification code." },
      { msg: "Email from your pharmacy's official app notification: 'Your prescription is ready for pickup at 123 Main St. Open your pharmacy app or call the store number on your bottle.'", isScam: false, why: "No urgent link, no password/SSN request, and directs you to the official app or bottle number." },
      { msg: "Pop-up on your computer: 'VIRUS DETECTED! Call Microsoft Support immediately at 1-888-555-0194 and do not close this window.'", isScam: true, why: "Classic tech-support scare pop-up. Close the browser tab and never call pop-up phone numbers." },
      { msg: "Text from an unknown number: 'Hi Mom, I dropped my phone and I'm texting from a friend's number. Can you Zelle $800 right now for a bill?'", isScam: true, why: "Family impersonation text asking for immediate money via Zelle. Call their real number first." }
    ],
    post: [
      { msg: "Phone call sounding like your grandson: 'Grandma, I was in a car accident and broke my nose, please wire $1,500 bail money and don't tell Mom.'", isScam: true, why: "Classic AI voice-clone emergency scam + secrecy request. Hang up and verify with your family safe word." },
      { msg: "Email: 'Medicare Coverage Suspended Today, Click here to verify your Social Security number and keep your benefits.'", isScam: true, why: "Medicare never emails links asking for your SSN under a same-day threat." },
      { msg: "Paper letter from your town senior center listing next month's free community calendar and the town's published office phone number.", isScam: false, why: "No urgent payment demand, no secret codes, and uses an independently verifiable town number." },
      { msg: "Phone call: 'This is the IRS. A warrant has been issued for unpaid taxes, buy $1,000 in Apple Gift Cards to clear your record today.'", isScam: true, why: "No government agency ever demands gift cards or threatens immediate arrest by phone." },
      { msg: "Email reminder from your doctor's office: 'You have an appointment Tuesday at 10:00 AM. To reschedule, call our office number on your appointment card.'", isScam: false, why: "Simple appointment reminder with no link asking for login credentials or payment." }
    ]
  },
  "Doctors & Medical Offices": {
    pre: [
      { msg: "Email to front desk: 'URGENT HIPAA Audit Notice: Download attached Audit_Form.html and sign in with your EHR password within 2 hours.'", isScam: true, why: "Fake urgency + HTML attachment credential harvester asking for EHR login." },
      { msg: "Phone call: 'Hi, this is EHR Support Desk. We need to push a critical patch, read me your MFA code and install this remote tool.'", isScam: true, why: "Spoofed IT support asking for MFA codes and remote access." },
      { msg: "Calendar invite from your practice manager's internal clinic email for Thursday's staff meeting, with no external links or login requests.", isScam: false, why: "Expected internal message with no credential or payment request." },
      { msg: "Email from 'Dr. Patel (CEO) <drpatel.clinic@gmail.com>': 'I'm with a patient, please purchase 6 $200 Amazon gift cards for staff appreciation and email me the codes.'", isScam: true, why: "Classic executive/physician impersonation using a personal Gmail address and gift cards." },
      { msg: "Email with attachment 'Patient_Referral_Scan.zip' from an unfamiliar free webmail sender saying 'See urgent records inside.'", isScam: true, why: "Unexpected .zip attachment from an unverified external address is a common malware delivery lure." }
    ],
    post: [
      { msg: "Email from 'LabSupply Billing <billing@labsupply-pay.co>': 'Our bank changed today. Please send this month's ACH wire to the new account below.'", isScam: true, why: "Look-alike domain + sudden ACH change. Always verify by calling the vendor's known phone number." },
      { msg: "Email: 'You have 1 encrypted patient fax waiting, click login-portal-verify.net to view.'", isScam: true, why: "Unfamiliar look-alike domain fishing for clinic portal credentials." },
      { msg: "Reminder posted on your clinic's official intranet announcing scheduled EHR maintenance this Sunday night.", isScam: false, why: "Posted on the official internal intranet with no link asking for passwords or codes." },
      { msg: "Email: 'Microsoft 365 Mailbox Full, Your clinic email will stop receiving patient messages in 1 hour unless you re-enter your password here.'", isScam: true, why: "Fake 1-hour deadline trying to steal Microsoft 365 clinic login credentials." },
      { msg: "Printed notice from your known medical supply vendor handed to the front desk by your regular rep with no change in billing instructions.", isScam: false, why: "Verified in-person source with no urgent payment change or credential request." }
    ]
  },
  "Students & Schools": {
    pre: [
      { msg: "Email: 'School IT Alert: Your student account will be deleted tonight. Click bit.ly/school-reset to keep your email.'", isScam: true, why: "Artificial same-day deadline + shortened link trying to steal school login." },
      { msg: "Email: 'Part-Time Remote Assistant, $450/week! Text your personal phone and bank name to receive a startup check.'", isScam: true, why: "Fake student job check scam asking to move off-platform and share banking info." },
      { msg: "Announcement inside Google Classroom from your AP teacher posting Friday's lab rubric.", isScam: false, why: "Inside the official school platform from your known teacher, no login/payment ask." },
      { msg: "DM on Instagram from a stranger: 'I accidentally reported your account, screenshot the password reset link we send you so support can restore it.'", isScam: true, why: "Account takeover scam using a real password reset link to hijack your profile." },
      { msg: "Text message: 'Your Apple ID was used in another state. Tap apple-verify-alert.co now to lock your iPhone.'", isScam: true, why: "Look-alike domain trying to steal your Apple ID and password." }
    ],
    post: [
      { msg: "Text message: 'USPS: Your package cannot be delivered due to an invalid ZIP. Update address at usps-track-fee.info ($0.30 redelivery).'", isScam: true, why: "Fake domain + tiny fee lure to harvest debit/credit card details." },
      { msg: "Email: 'Congratulations! You won a $2,500 emergency student grant, enter your school password and SSN to claim today.'", isScam: true, why: "Unexpected prize lure + credential/SSN theft." },
      { msg: "Email from your guidance counselor using the official school domain reminding seniors of the published FAFSA deadline, telling you to log in at studentaid.gov.", isScam: false, why: "Official sender + directs you to type the official .gov domain yourself." },
      { msg: "Email: 'Shared Google Doc: Final Exam Answers, Sign in with your school email on docs-view-login.net to open.'", isScam: true, why: "Curiosity lure pointing to a fake Google login page." },
      { msg: "Notification inside your school's official student portal showing your updated quarter grades.", isScam: false, why: "Inside the official portal you navigated to directly, with no external link or code ask." }
    ]
  }
};
