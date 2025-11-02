const addParticipant = document.getElementById('addParticipant');
const createPairings = document.getElementById('submit');
const sendEmailsButton = document.getElementById('sendEmails');
const exportCSV = document.getElementById('exportCSV');
const importCSV = document.getElementById('importCSV');
const resultsDiv = document.getElementById("results");
let participantCount = 1;
let participants = []; //all participants inputted
let historicalArray = []; //import csv array with gifter data here


//EVENT LISTENERS
addParticipant.addEventListener("click", function (event) {
    //create new participant container div
    event.preventDefault();
    participantCount++;

    const div = document.createElement('div');
    div.className = 'participant-inputs';
    div.innerHTML = `
        <input name="name${participantCount}" type="text" placeholder="Participant's Name" required>
        <input name="email${participantCount}" type="email" placeholder="Participant's Email" required>
        <input name="group${participantCount}" type="number" placeholder="Participant Grouping" required>
        <button type="button" class="delete-participant" onclick="this.parentElement.remove()">Delete</button>
    `;

    document.getElementById('participant-container').appendChild(div);
});

createPairings.addEventListener("click", function (event) {
    event.preventDefault();
    participants = collectParticipants();

    if (participants.length < 2) {
        alert("You need at least 2 participants to create pairings.");
        return;
    }

    pairings = createSecretSantaPairs(participants);

    if (pairings.length > 0) {
        displayPairings(pairings);
        exportCSV.style.display = 'inline';
        sendEmailsButton.style.display = 'inline';
    } else {
        alert("Couldn't create valid pairings. Please try again.");
    }
});

sendEmailsButton.addEventListener("click", function() {
    sendEmails(pairings);
});

importCSV.addEventListener("change", function (event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const csvData = e.target.result;
            historicalArray = parseCSV(csvData);
            console.log("Historical data loaded:", historicalArray);
            populateParticipants(historicalArray);
        };
        reader.readAsText(file);
    }
});

exportCSV.addEventListener("click", function(event) {
    event.preventDefault();
    const csvContent = generateCSV(pairings);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `SecretSantaPairings_${new Date().getFullYear()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});


//FUNCTIONS
function collectParticipants() {
    //collect data into an array from the input fields
    const participantInputs = document.querySelectorAll('.participant-container .participant-inputs');
        let participantsArray = [];

        participantInputs.forEach((inputGroup, index) => {
            let participant = {
                name: inputGroup.querySelector(`input[name="name${index + 1}"]`).value,
                email: inputGroup.querySelector(`input[name="email${index + 1}"]`).value,
                group: inputGroup.querySelector(`input[name="group${index + 1}"]`).value,
                year: new Date().getFullYear()
            };
            participantsArray.push(participant);
        });
        return participantsArray;
};

function createSecretSantaPairs(participants) {
    //randomize the array, then create pairs with the participants
    //check that name !== name and group !== group
    const maxAttempts = 100;
    let pairings = [];

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        let shuffled = shuffleArray(participants.slice());
        pairings = [];
        let usedReceivers = new Set();
        let valid = true;

        for (let i = 0; i < participants.length; i++) {
            let gifter = participants[i];
            let receiverFound = false;

            for (let j = 0; j < shuffled.length; j++) {
                let potentialReceiver = shuffled[j];

                if (
                    potentialReceiver.name !== gifter.name && 
                    potentialReceiver.group !== gifter.group && 
                    !usedReceivers.has(potentialReceiver.name)  &&
                    !checkAgainstHistory(gifter.name, potentialReceiver.name)
                ) {
                    pairings.push({
                        gifter: gifter,
                        receiver: potentialReceiver
                    });
                    usedReceivers.add(potentialReceiver.name);
                    receiverFound = true;
                    break;
                }
            }

            if (!receiverFound) {
                valid = false;
                break;
            }
        }

        if (valid) {
            return pairings;
        }
    }

    console.warn("Could not find valid pairings after maximum attempts.");
    return pairings;
}

function shuffleArray (array) {
    //google the function
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
};

function checkAgainstHistory (gifterName, receiverName) {
    //check pairs against the imported csv
    //additionally add functionality to combine csvs so that
    //all pairings from previous years can be checked
    return historicalArray.some(pair => 
        pair.gifter === gifterName && pair.receiver === receiverName
    );
}

function parseCSV(csvData) {
    // Make CSV usable
    const lines = csvData.split("\n");
    return lines.slice(1).map(line => {
        const [gifter, receiver, email, group] = line.split(",").map(item => item.trim());
        return { gifter, receiver, email, group };
    }).filter(participant => participant.gifter && participant.receiver);
}



function generateCSV(pairings) {
    let csvContent = "Gifter,Receiver,Email,Group,Year\n";

    pairings.forEach(pair => {
        csvContent += `${pair.gifter.name},${pair.receiver.name},${pair.gifter.email},${pair.gifter.group},${pair.gifter.year}\n`;
    });

    return csvContent;
}

function displayPairings (pairings) {
    resultsDiv.innerHTML = "";

    const ul = document.createElement("ul");
    pairings.forEach(pair => {
        const li = document.createElement("li");
        li.innerHTML = `${pair.gifter.name} will give a gift to ${pair.receiver.name}`;
        ul.appendChild(li);
    });

    resultsDiv.appendChild(ul);
};

function populateParticipants(data) {
    const participantContainer = document.getElementById('participant-container');
    
    participantContainer.innerHTML = '';

    const uniqueParticipants = new Map();

    data.forEach(participant => {
        if (!uniqueParticipants.has(participant.gifter)) {
            uniqueParticipants.set(participant.gifter, participant);
        }
    });

    let index = 1;
    uniqueParticipants.forEach((participant) => {
        const div = document.createElement('div');
        div.className = 'participant-inputs';
        div.innerHTML = `
            <input name="name${index}" type="text" placeholder="Participant's Name" value="${participant.gifter}" required>
            <input name="email${index}" type="email" placeholder="Participant's Email" value="${participant.email || ''}" required>
            <input name="group${index}" type="number" placeholder="Participant Grouping" value="${participant.group || ''}" required>
            <button type="button" class="delete-participant" onclick="this.parentElement.remove()">Delete</button>
        `;
        participantContainer.appendChild(div);
        index++;
    });

    participantCount = uniqueParticipants.size;
}

function sendEmails(pairings, batchSize = 5) {
    let batchIndex = 0;

    function sendNextBatch() {
        const currentBatch = pairings.slice(batchIndex, batchIndex + batchSize);
        currentBatch.forEach(pair => {
            const templateParams = {
                gifter: pair.gifter.name,
                email: pair.gifter.email,
                receiver: pair.receiver.name
            };

            emailjs.send('service_632run3', 'template_i6a48rn', templateParams)
                .then(function(response) {
                    console.log('Email sent successfully!', response.status, response.text);
                }, function(error) {
                    console.error('Failed to send email:', error);
                });
        });

        batchIndex += batchSize;
        if (batchIndex < pairings.length) {
            setTimeout(sendNextBatch, 5000);  // Pause for 5 seconds before sending the next batch
        }
    }

    sendNextBatch();
}




