const baseURL = 'http://localhost:5000'
//images links
let avatar = './avatar/Avatar-No-Background.png'
let meImage = './avatar/Avatar-No-Background.png'
let friendImage = './avatar/Avatar-No-Background.png'

function getUserId(user) {
    return (user?._id || user?.id || '').toString();
}

function getUserDisplayName(user) {
    if (!user) return 'Unknown User';
    if (user.userName) return user.userName;
    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    return fullName || user.email || 'Unknown User';
}

function getImageUrl(image) {
    if (!image) return avatar;
    if (typeof image === 'string' && (image.startsWith('http://') || image.startsWith('https://') || image.startsWith('data:'))) {
        return image;
    }
    return `${baseURL}/uploads/${image}`;
}

function extractConnections(user) {
    const myId = getUserId(user);
    const connectionsMap = new Map();
    const followItems = [
        ...(Array.isArray(user?.followings) ? user.followings : []),
        ...(Array.isArray(user?.followers) ? user.followers : []),
    ];

    for (const item of followItems) {
        if (!item) continue;
        const status = item.status ? String(item.status).toLowerCase() : '';
        if (status === 'pending' || status === 'rejected') continue;

        let targetUser = null;
        if (item.id && typeof item.id === 'object') {
            targetUser = item.id;
        } else if (typeof item.id === 'string' && item.id.trim()) {
            targetUser = { _id: item.id, firstName: 'User', lastName: item.id.slice(-4) };
        } else if (!('id' in item) && !('status' in item) && (item.firstName || item.lastName || item.userName || item.email)) {
            targetUser = item;
        }

        if (!targetUser) continue;

        const targetId = getUserId(targetUser);
        if (targetId && targetId !== myId && !connectionsMap.has(targetId)) {
            connectionsMap.set(targetId, targetUser);
        }
    }

    if (connectionsMap.size == 0 && Array.isArray(user?.friends)) {
        for (const friend of user.friends) {
            const friendId = getUserId(friend);
            if (friendId && friendId !== myId && !connectionsMap.has(friendId)) {
                connectionsMap.set(friendId, friend);
            }
        }
    }

    return Array.from(connectionsMap.values());
}



const classicToken = localStorage.getItem("token")
const token = `Bearer ${classicToken}`;
let globalProfile = {};
const headers = {
    'Content-Type': 'application/json; charset=UTF-8',
    'authorization': token
};
const clintIo = io(baseURL, {
    auth: { authorization: classicToken }
})

clintIo.on("connect_error", (err) => {
    console.log("connect_error:", err.message);
});

clintIo.on("custom_error", (err) => {
    console.log("custom_error:", err.message);
});

clintIo.emit("profile", { name: "FROM FE TO BE" })
clintIo.on("offline", data => {
    console.log({ data });

})



// clintIo.on("likePost", (data) => {
//     console.log({ likePost: data });

// })


// // // collect messageInfo
function sendMessage(sendTo, type) {
    console.log({ sendTo, type });


    if (type == "ovo") {
        const data = {
            content: $("#messageBody").val(),
            sendTo,
        }
        console.log({ data });

        clintIo.emit('sendMessage', data)
    } else if (type == "group") {
        const data = {
            content: $("#messageBody").val(),
            groupId: sendTo,
        }
        clintIo.emit('sendGroupMessage', data)

    }

}

// // // // // //sendCompleted
clintIo.on('successMessage', (data) => {

    const onclickAttr = document.getElementById("sendMessage").getAttribute("onclick")
    const [base, currentOpenedChat] = onclickAttr?.match(/sendMessage\('([^']+)'/) || [];

    const { content, sendTo } = data
    console.log({ sendTo, currentOpenedChat });

    if (sendTo == currentOpenedChat) {
        const div = document.createElement('div');

        div.className = 'me text-end p-2';
        div.dir = 'rtl';
        const imagePath = getImageUrl(globalProfile?.image);
        div.innerHTML = `
    <img class="chatImage" src="${imagePath}" alt="" srcset="">
    <span class="mx-2">${content}</span>
    `;
        document.getElementById('messageList').appendChild(div);
        $(".noResult").hide()
        $("#messageBody").val('')
    }
})


// // // // // // // // // // //receiveMessage
clintIo.on("newMessage", (data) => {
    console.log({ RM: data });
    const { content, from, groupId } = data
    console.log({ content, from, groupId });

    const imagePath = getImageUrl(from?.image);
    const fromId = getUserId(from);
    const myId = getUserId(globalProfile);
    const onclickAttr = document.getElementById("sendMessage").getAttribute("onclick")
    const [base, currentOpenedChat] = onclickAttr?.match(/sendMessage\('([^']+)'/) || [];
    console.log({ currentOpenedChat });
    console.log({ onclickAttr, currentOpenedChat });

    if ((!groupId && currentOpenedChat === fromId) || (groupId && currentOpenedChat === groupId)) {
        if (fromId !== myId) {
            const div = document.createElement('div');
            div.className = 'myFriend p-2';
            div.dir = 'ltr';
            div.innerHTML = `
    <img class="chatImage" src="${imagePath}" alt="" srcset="">
    <span class="mx-2">${content}</span>
    `;
            document.getElementById('messageList').appendChild(div);
        } else {
            const div = document.createElement('div');
            div.className = 'myFriend p-2';
            div.dir = 'rtl';
            div.innerHTML = `
    <img class="chatImage" src="${imagePath}" alt="" srcset="">
    <span class="mx-2">${content}</span>
    `;
            document.getElementById('messageList').appendChild(div);
            $("#messageBody").val('')
        }

    } else {

        if (groupId) {
            $(`#g_${groupId}`).show();
        } else if (fromId) {
            $(`#c_${fromId}`).show();

        }
        const audio = document.getElementById("notifyTone");
        audio.currentTime = 0; // restart from beginning
        audio.play().catch(err => console.log("Audio play blocked:", err));
    }
})


// // // ******************************************************************** Show chat conversation
function showData(sendTo, messages) {
    document.getElementById("sendMessage").setAttribute("onclick", `sendMessage('${sendTo}' , "ovo")`);
    console.log({ messages });

    document.getElementById('messageList').innerHTML = ''
    if (messages?.length) {
        $(".noResult").hide()
        for (const message of messages) {

            if (getUserId(message.createdBy) === getUserId(globalProfile)) {
                const div = document.createElement('div');
                div.className = 'me text-end p-2';
                div.dir = 'rtl';
                div.innerHTML = `
                <img class="chatImage" src="${getImageUrl(globalProfile?.image)}" alt="" srcset="">
                <span class="mx-2">${message.content}</span>
                `;
                document.getElementById('messageList').appendChild(div);
            } else {

                const div = document.createElement('div');
                div.className = 'myFriend p-2';
                div.dir = 'ltr';
                div.innerHTML = `
                <img class="chatImage" src="${getImageUrl(message.createdBy?.image)}" alt="" srcset="">
                <span class="mx-2">${message.content}</span>
                `;
                document.getElementById('messageList').appendChild(div);
            }

        }
    } else {
        const div = document.createElement('div');

        div.className = 'noResult text-center  p-2';
        div.dir = 'ltr';
        div.innerHTML = `
        <span class="mx-2">Say Hi to start the conversation.</span>
        `;
        document.getElementById('messageList').appendChild(div);
    }

    $(`#c_${sendTo}`).hide();


}

// // // // // // // // //get chat conversation between 2 users and pass it to ShowData fun
function displayChatUser(userId) {
    console.log({ userId });
    axios({
        method: 'get',
        url: `${baseURL}/chat?friendId=${userId}&page=1&limit=4`,
        headers
    }).then(function (response) {
        const data = response.data?.data;
        const docs = Array.isArray(data)
            ? data
            : (data?.docs || data?.messages || data?.chat?.messages || []);
        console.log({ docs, data });
        showData(userId, docs);

    }).catch(function (error) {
        console.log(error);
        const status = error?.status || error?.response?.status;
        console.log({ status });
        if (status) {
            showData(userId, 0)
        } else {
            alert("Ops something went wrong")
        }

    });
}

// // // // ********************************************************************
// // // // // ******************************************************************** Show  group chat conversation
function showGroupData(sendTo, messages) {

    document.getElementById("sendMessage").setAttribute("onclick", `sendMessage('${sendTo}' , "group")`);

    document.getElementById('messageList').innerHTML = ''
    if (messages?.length) {
        $(".noResult").hide()

        for (const message of messages) {

            if (getUserId(message.createdBy) === getUserId(globalProfile)) {
                const div = document.createElement('div');
                div.className = 'me text-end p-2';
                div.dir = 'rtl';
                div.innerHTML = `
                <img class="chatImage" src="${getImageUrl(globalProfile?.image)}" alt="" srcset="">
                <span class="mx-2">${message.content}</span>
                `;
                document.getElementById('messageList').appendChild(div);
            } else {

                const div = document.createElement('div');
                div.className = 'myFriend p-2';
                div.dir = 'ltr';
                const friendImage = getImageUrl(message.createdBy?.image);
                div.innerHTML = `
                <img class="chatImage" src="${friendImage}" alt="" srcset="">
                <span class="mx-2">${message.content}</span>
                `;
                document.getElementById('messageList').appendChild(div);
            }

        }
    } else {
        const div = document.createElement('div');

        div.className = 'noResult text-center  p-2';
        div.dir = 'ltr';
        div.innerHTML = `
        <span class="mx-2">Say Hi to start the conversation.</span>
        `;
        document.getElementById('messageList').appendChild(div);
    }
    $(`#g_${sendTo}`).hide();


}
// // // // // // // ********************************************************************
function displayGroupChat(groupId) {
    console.log({ groupId });
    axios({
        method: 'get',
        url: `${baseURL}/chat/group?groupId=${groupId}&page=1&limit=4`,
        headers
    }).then(function (response) {
        const data = response.data?.data;
        const docs = Array.isArray(data)
            ? data
            : (data?.docs || data?.messages || data?.chat?.messages || []);
        meImage = getImageUrl(globalProfile?.image)
        showGroupData(groupId, docs)

    }).catch(function (error) {
        console.log(error);
        const status = error?.status || error?.response?.status;
        console.log({ status });
        if (status) {
            showGroupData(groupId, 0)
        } else {
            alert("Ops something went wrong")
        }

    });
}
// // // // ==============================================================================================


// // ********************************************************* Show Users list 
// Display Users
function getUserData() {
    axios({
        method: 'get',
        url: `${baseURL}/user`,
        headers
    }).then(function (response) {
        console.log(response.data?.data);

        const responseData = response.data?.data;
        const user = responseData?.user || responseData;
        const groups = responseData?.groups || user?.groups || [];
        console.log({ user });

        if (!user) return;

        globalProfile = user;
        const imagePath = getImageUrl(user.image);
        document.getElementById("profileImage").src = imagePath;
        document.getElementById("userName").innerHTML = getUserDisplayName(user);
        showUsersData(extractConnections(user));
        showGroupList(groups);
    }).catch(function (error) {
        console.log(error);
    });
}
// Show followers/followings list
function showUsersData(users = []) {
    let cartonna = ``
    for (let i = 0; i < users.length; i++) {
        const userId = getUserId(users[i]);
        const imagePath = getImageUrl(users[i]?.image);
        const displayName = getUserDisplayName(users[i]);
        cartonna += `
        <div onclick="displayChatUser('${userId}')" class="chatUser my-2">
        <img class="chatImage" src="${imagePath}" alt="" srcset="">
        <span class="ps-2">${displayName}</span>
        <span id="${"c_" + userId}" class="ps-2 closeSpan">
           🟢
        </span>
    </div>
        
        `
    }


    document.getElementById('chatUsers').innerHTML = cartonna;
}

// // // // // Show groups list
function showGroupList(groups = []) {
    let cartonna = ``
    for (let i = 0; i < groups.length; i++) {
        let imagePath = avatar;
        if (groups[i].groupImage) {
            imagePath = `${baseURL}/uploads/${groups[i].groupImage}`
        }
        cartonna += `
        <div onclick="displayGroupChat('${groups[i]._id}')" class="chatUser my-2">
        <img class="chatImage" src="${imagePath}" alt="" srcset="">
        <span class="ps-2">${groups[i].groupName}</span>
           <span id="${"g_" + groups[i]._id}" class="ps-2 closeSpan">
           🟢
        </span>
    </div>

        `
        clintIo.emit("join_room", { roomId: groups[i]._id })

    }


    document.getElementById('chatGroups').innerHTML = cartonna;
}
getUserData()




