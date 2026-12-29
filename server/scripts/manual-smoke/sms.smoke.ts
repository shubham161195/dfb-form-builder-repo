import smsService from '@services/sms.service';

// This file is only for testing the SMS service. It is not part of the application codebase.

async function test() {
    try {
        const response = await smsService.send({
            to: '918103084226',
            message: 'Hello from SMS Service',
        });

        console.log(response);
    } catch (error) {
        console.error(error);
    }
}

test();