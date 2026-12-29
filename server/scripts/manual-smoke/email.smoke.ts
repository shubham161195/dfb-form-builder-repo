import { TransporterService } from '@library/email';
import emailService from '@services/email.service';

// This file in only for testing the email service. It is not part of the application codebase.

async function test() {
    try {
        console.log('Verifying SMTP...');
        await TransporterService.verify();
        console.log('SMTP Verified');

        const response = await emailService.send({
            to: 'pragya.kushwah@rws.com',
            subject: 'Email Library Test',
            template: 'welcome',
            data: {
                name: 'Pragya',
                company: 'Rws',
                loginUrl: 'https://google.com',
            },
        });

        console.log(response);
    } catch (error) {
        console.error(error);
    }
}

test();