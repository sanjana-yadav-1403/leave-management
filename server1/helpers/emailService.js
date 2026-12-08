const nodemailer = require('nodemailer');

//ZOHO SMTP TRANSPORTER
const transporter = nodemailer.createTransport({
    host: 'smtp.zoho.com',
    port: 465,
    secure: true,
    auth: {
        user: process.env.ZOHO_EMAIL,
        pass: process.env.ZOHO_PASSWORD
    }
});

//Verify transporter connection on startup
transporter.verify((error, success) => {
    if (error) {
        console.error('Email transporter error:', error.message);
    } else {
        console.log('Email service ready via Zoho SMTP');
    }
});

//TEMPLATE 1: Leave Request -> Send mail to manager
const sendLeaveRequestToManager = async ({
    managerEmail,
    managerName,
    employeeName,
    leaveTypeName,
    fromDate,
    toDate,
    totalDays,
    reason
}) => {
    const formattedFrom = new Date(fromDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const formattedTo = new Date(toDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    const mailOptions = {
        from: `"Leave Management System" <${process.env.ZOHO_EMAIL}>`,
        to: managerEmail,
        subject: `Leave Request from ${employeeName}`,
        html: `
            <div style="font-family: arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">

                <!-- Header -->
                <div style="padding: 24px; text-align: center;">
                    <h2 style="margin: 0; font-size: 22px;">New Leave Request</h2>
                </div>

                <!-- Body -->
                <div style="padding: 28px 32px;">
                    <p style="color: #374151; font-size: 16px;">Hi <strong>${managerName}</strong>,</p>
                    <p style="color: #374151; font-size: 15px;">
                        <strong>${employeeName}</strong> has submitted a leave request that requires your approval.
                    </p>

                    <!-- Details Table -->
                    <table style="width: 100%; border-collapse: collapse; margin: 20px 0; border-radius: 6px; overflow: hidden;">
                        <tr style="background-color: #F3F4F6;">
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280; width: 40%;">Leave Type</td>
                            <td style="padding: 12px 16px; color: #111827;">${leaveTypeName}</td>
                        </tr>
                        <tr>
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">From Date</td>
                            <td style="padding: 12px 16px; color: #111827;">${formattedFrom}</td>
                        </tr>
                        <tr style="background-color: #F3F4F6;">
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">To Date</td>
                            <td style="padding: 12px 16px; color: #111827;">${formattedTo}</td>
                        </tr>
                        <tr>
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">Total Days</td>
                            <td style="padding: 12px 16px; color: #111827;">${totalDays} day(s)</td>
                        </tr>
                        <tr style="background-color: #F3F4F6;">
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">Reason</td>
                            <td style="padding: 12px 16px; color: #111827;">${reason}</td>
                        </tr>
                    </table>

                    <p style="color: #374151; font-size: 14px;">
                        Please login to the portal to <strong>Approve</strong> or <strong>Reject</strong> this request.
                    </p>

                    <!-- CTA Button -->
                    <div style="text-align: center; margin: 28px 0;">
                        <a href="${process.env.CLIENT_URL}/manager/leaves" 
                        style="background-color: #4F46E5; color: white; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-size: 15px; font-weight: bold;">
                        Review Leave Request
                        </a>
                    </div>
                </div>

                <!-- Footer -->
                <div style="background-color: #F9FAFB; padding: 16px 32px; text-align: center; border-top: 1px solid #E5E7EB;">
                    <p style="color: #9CA3AF; font-size: 12px; margin: 0;">
                        This is an automated email from your Leave Management System.
                    </p>
                </div>
            </div>
        `
    };

    await transporter.sendMail(mailOptions);
    console.log(`Leave request email sent to manager: ${managerEmail}`);
};

//TEMPLATE 2: Leave Approved - email to employee
const sendLeaveApprovedToEmployee = async ({
    employeeEmail,
    employeeName,
    managerName,
    leaveTypeName,
    fromDate,
    toDate,
    totalDays,
    comment
}) => {
    const formattedFrom = new Date(fromDate).toLocaleDateString('en-IN', {day: '2-digit', month: 'short', year: 'numeric'});
    const formattedTo = new Date(toDate).toLocaleDateString('en-IN', {day: '2-digit', month: 'short', year: 'numeric'});

    const mailOptions = {
        from: `"Leave Management System" <${process.env.ZOHO_EMAIL}>`,
        to: `${employeeEmail}`,
        subject: 'Your Leave Request has been approved',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">

                <!--Header-->
                <div style="background-color: #16A34A; padding: 24px; text-align: center;">
                    <h2 style="color: white; margin: 0; font-size: 22px;">Leave Approved</h2>
                </div>

                <!--Body-->
                <div style="padding: 28px 32px;">
                    <p style="font-size: 16px;">Hi <strong>${employeeName}</strong>,</p>
                    <p style="font-size: 15px;">
                        Your leave request has been <strong style="color: #16A34A;">approved</strong> by <strong>${managerName}</strong>.
                    </p>

                    <!--Details Table-->
                    <table style="width: 100%; border-collapse: collapse; margin: 20px 0; border-radius: 6px; overflow: hidden;">
                        <tr style="background-color: #F0FDF4;">
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280; width: 40%;">Leave Type</td>
                            <td style="padding: 12px 16px; color: #111827;">${leaveTypeName}</td>
                        </tr>
                        <tr>
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">From Date</td>
                            <td style="padding: 12px 16px; color: #111827;">${formattedFrom}</td>
                        </tr>
                        <tr style="background-color: #F0FDF4;">
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">To Date</td>
                            <td style="padding: 12px 16px; color: #111827;">${formattedTo}</td>
                        </tr>
                        <tr>
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">Total Days</td>
                            <td style="padding: 12px 16px; color: #111827;">${totalDays} day(s)</td>
                        </tr>
                        ${comment ? `
                        <tr style="background-color: #F0FDF4;">
                            <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">Manager's Comment</td>
                            <td style="padding: 12px 16px; color: #111827;">${comment}</td>
                        </tr>` : ''}
                    </table>

                    <p style="background-color: #8a8d92; font-size: 14px;">
                        You can view your leave details on the portal!
                    </p>

                    <div style="text-align: center; margin: 28px 0;">
                        <a href = "${process.env.CLIENT_URL}/employee/leavehistory"
                            style = "background-color: #16A34A; color: white; padding: 12px 8px; text-decoration: none; border-radius: 6px; font-size: 15px; font-weight: bold;">
                            View Leave Details
                        </a>
                    </div>
                </div>
            </div>
        `
    }

    await transporter.sendMail(mailOptions);
    console.log(`Leave approved email sent to employee: ${employeeEmail}`);
};


//TEMPLATE 3: Leave Rejected - email to employee
const sendLeaveRejectedToEmployee = async ({
  employeeEmail,
  employeeName,
  managerName,
  leaveTypeName,
  fromDate,
  toDate,
  totalDays,
  comment
}) => {
  const formattedFrom = new Date(fromDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const formattedTo   = new Date(toDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const mailOptions = {
    from: `"Leave Management System" <${process.env.ZOHO_EMAIL}>`,
    to: employeeEmail,
    subject: `Your Leave Request Has Been Rejected`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
        
        <!-- Header -->
        <div style="background-color: #DC2626; padding: 24px; text-align: center;">
          <h2 style="color: white; margin: 0; font-size: 22px;">Leave Rejected</h2>
        </div>

        <!-- Body -->
        <div style="padding: 28px 32px;">
          <p style="color: #374151; font-size: 16px;">Hi <strong>${employeeName}</strong>,</p>
          <p style="color: #374151; font-size: 15px;">
            Unfortunately, your leave request has been <strong style="color: #DC2626;">rejected</strong> by <strong>${managerName}</strong>.
          </p>

          <!-- Details Table -->
          <table style="width: 100%; border-collapse: collapse; margin: 20px 0; border-radius: 6px; overflow: hidden;">
            <tr style="background-color: #FEF2F2;">
              <td style="padding: 12px 16px; font-weight: bold; color: #6B7280; width: 40%;">Leave Type</td>
              <td style="padding: 12px 16px; color: #111827;">${leaveTypeName}</td>
            </tr>
            <tr>
              <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">From Date</td>
              <td style="padding: 12px 16px; color: #111827;">${formattedFrom}</td>
            </tr>
            <tr style="background-color: #FEF2F2;">
              <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">To Date</td>
              <td style="padding: 12px 16px; color: #111827;">${formattedTo}</td>
            </tr>
            <tr>
              <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">Total Days</td>
              <td style="padding: 12px 16px; color: #111827;">${totalDays} day(s)</td>
            </tr>
            ${comment ? `
            <tr style="background-color: #FEF2F2;">
              <td style="padding: 12px 16px; font-weight: bold; color: #6B7280;">Reason for Rejection</td>
              <td style="padding: 12px 16px; color: #111827;">${comment}</td>
            </tr>` : ''}
          </table>

          <div style="text-align: center; margin: 28px 0;">
            <a href="${process.env.CLIENT_URL}/employee/leave-history" 
               style="background-color: #DC2626; color: white; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-size: 15px; font-weight: bold;">
              View Leave History
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="background-color: #F9FAFB; padding: 16px 32px; text-align: center; border-top: 1px solid #E5E7EB;">
          <p style="color: #9CA3AF; font-size: 12px; margin: 0;">
            This is an automated email from your Leave Management System.
          </p>
        </div>

      </div>
    `
  };

  await transporter.sendMail(mailOptions);
  console.log(`Leave rejected email sent to employee: ${employeeEmail}`);
};

module.exports = {
    sendLeaveRequestToManager,
    sendLeaveApprovedToEmployee,
    sendLeaveRejectedToEmployee
};