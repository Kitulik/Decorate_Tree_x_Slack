import { App } from "@slack/bolt";
import { config } from "dotenv";
import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, get, push, update } from "firebase/database";

const firebaseConfig = {
    apiKey: "AIzaSyDbqx1XWr2c20ihxU04CWht-8HouPxH27k",
    authDomain: "christmasstree-slack.firebaseapp.com",
    databaseURL: "https://christmasstree-slack-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "christmasstree-slack",
    storageBucket: "christmasstree-slack.firebasestorage.app",
    messagingSenderId: "1074446768273",
    appId: "1:1074446768273:web:72da1b9140f6ed91c20730"
};

config();

// Initialize Firebase
const firebase = initializeApp(firebaseConfig);
const database = getDatabase(firebase);

const app = new App({
    token: process.env.SLACK_BOT_TOKEN!,
    signingSecret: process.env.SLACK_SIGNING_SECRET!,
});

(async () => {
    app.event('member_joined_channel', async ({ event, say }) => {
        if (event.channel === process.env.CHANNEL_ID) {
            const snapshot = await get(ref(database, 'users/' + event.user));
            if (!snapshot.exists()) {
                await say(`<@${event.user}> Welcome, I am so happy that you want to decorate Kituliks Christmass tree. I am sending You DM with more informations`)

                await app.client.chat.postMessage({
                    channel: event.user,
                    text: 'Hello'
                })

                set(ref(database, 'users/' + event.user), {
                    state: 1
                });
            } else {
                await say(`<@${event.user}> Welcome back, hope you are ready to create some new ornaments for Kituliks tree`)
            }
        }
    });

    app.command('/reset', async ({ command, ack }) => {
        await ack();

        await app.client.chat.postMessage({
            channel: command.user_id,
            text: 'I reseted your progress now go to Kituliks Tree website and Click "Get position" then follow given instructions.'
        })

        set(ref(database, 'users/' + command.user_id), {
            state: 1
        });
    })

    app.message(async ({ message, say }) => {
        if (message.channel_type !== 'im' || message.subtype !== undefined) {
            return;
        }

        const snapshotDM = await get(ref(database, 'users/' + message.user + '/state'))
        const state = snapshotDM.exists() ? snapshotDM.val() : null;

        const text = message.text;

        if (state == 1 && text) {
            //kontrola zda tu jsou cisla
            const cords = text.trim().split(/\s+/);

            const x = Number(cords[0]);
            const y = Number(cords[1]);

            if (cords.length !== 2 || !Number.isFinite(x) || !Number.isFinite(y)) {
                await say("That doesnt look right! Send me exactly what is on the website, for example: 50 20.");
                return;
            }

            if (x < 0 || x > 100 || y < 0 || y > 100) {
                await say("Coordinates must be between 0 and 100.");
                return;
            }

            update(ref(database, 'users/' + message.user), {
                state: 2,
                x: x,
                y: y
            });

            say("Greate now we have to figure out the color of the ornament. Chose one and send me a message: green or red or blue (dont worry they will have better quality on the website)");

            await app.client.chat.postMessage({
                channel: message.user!,
                text: "",
                blocks: [
                    {
                        type: "image",
                        image_url: "https://kitulik.cz/images/slack.jpg",//spravnaUrl
                        alt_text: "Image of ornaments"
                    }
                ]
            });
        } else if (state == 2 && text) {
            let picture;
            if (text == "green") {
                picture = "gift1.png"
            } else if (text == "red") {
                picture = "gift2.png"
            } else if (text == "blue") {
                picture = "gift3.png"
            } else {
                say("Almost there! Please send your chosen color exactly like this: green/red/blue");
                return;
            }

            update(ref(database, 'users/' + message.user), {
                state: 3,
                picture: picture
            });

            say("We are almost there. Now just send me a message that you want on your ornament to be displayed. maximal 200 characters(it will be visible to everyone).");

        } else if (state == 3 && text) {
            if (text.length < 1 || text.length > 200) {
                say("The message must be less than 200 characters and more than 1.")
                return;
            }

            const result = await app.client.users.info({
                user: message.user!
            })
            const name = result.user?.real_name || result.user?.name;

            update(ref(database, 'users/' + message.user), {
                message: text,
                name: name
            });

            if (!name || name.length > 30 || name.length < 1) {
                say("Please tell me the name that you want on your Ornament")
                update(ref(database, 'users/' + message.user), {
                    state: 3.2
                });
                return;
            } else {
                say(`One last thing, can we use this name for your ornament? "${name}" yes/no`);
                update(ref(database, 'users/' + message.user), {
                    state: 3.1
                });
            }

        } else if (state == 3.1 && text == "no") {
            update(ref(database, 'users/' + message.user), {
                state: 3.2,
            });

            say("No problem, tell me what is your prefered name.")
        } else if (state == 3.1 && text == "yes") {
            const snapshotName = await get(ref(database, 'users/' + message.user + "/name"));
            const name = snapshotName.val();

            await createOrnament(message.user, name)

            set(ref(database, 'users/' + message.user), {
                state: 1
            });

            say("Your ornament was created. Go look on it on the website. Now you can end or create another one just send me the new 2 numbers from website and we can create another one. See you")

        } else if (state == 3.2 && text) {
            if (!text || text.length > 30 || text.length < 1) {
                say("Your name is so long and even i cant process it please use name smaller than 30 characters. or is it too small?")
                return;
            }

            await createOrnament(message.user, text)

            set(ref(database, 'users/' + message.user), {
                state: 1
            });

            say("Your ornament was created. Go look on it on the website. Now you can end or create another one just send me the new 2 numbers from website and we can create another one. See you")
        } else {
            say("Sorry but I dont know this word i have extremely small word vocabulary use only the words i give you. Thank you :D")
        }
    })

    async function createOrnament(id: string, name: string) {

        const newGift = push(ref(database, "gifts"));

        const snapshotUSR = await get(ref(database, `users/${id}`));

        const user = snapshotUSR.val();

        const gift = {
            message: user.message,
            name: name,
            picture: user.picture,
            x: Number(user.x),
            y: Number(user.y)
        };

        await set(newGift, gift);

    }



    await app.start(process.env.PORT || 3001);

    app.logger.info('Your Slack bot is running!');
})();