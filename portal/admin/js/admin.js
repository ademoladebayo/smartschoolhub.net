// import Config from '../../utils/js/config.js';

// SOUND VARIABLES
var successSound = new Audio("../asset/sound/verified.mp3");
var warningSound = new Audio("../asset/sound/warning.mp3");
var errorSound = new Audio("../asset/sound/error1.mp3");
const timestamp = new Date().getTime();

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

//const config = new Config();

var ip = localStorage["ip"];
var domain = localStorage["domain"];
var studentIdSuffix = "";

// REMOTE ACCESS
// var ip = "http://192.168.42.168/smartschoolhub.net/SSHUB_BACKEND/server.php";
// var domain = "http://192.168.42.168/smartschoolhub.net";

window.addEventListener("online", () =>
  successtoast("<b>INTERNET CONNECTED</b>")
);
window.addEventListener("offline", () =>
  errortoast("<b>INTERNET DISCONNECTED</b>")
);

window.addEventListener("load", function () {
  setTimeout(() => {
    try {
      const firebaseConfig = {
        apiKey: "AIzaSyCLhWTc_4e5rGJeXV8qGCWZdZLTP0YrjCA",
        authDomain: "dextroux-technologies.firebaseapp.com",
        projectId: "dextroux-technologies",
        storageBucket: "dextroux-technologies.appspot.com",
        messagingSenderId: "1099192792266",
        appId: "1:1099192792266:web:2da00b0f913d84ec4ef033",
        measurementId: "G-QWNY4DPSNH",
      };
      const app = firebase.initializeApp(firebaseConfig);
      const messaging = firebase.messaging();

      // Listen for incoming messages (when app is in foreground)
      messaging.onMessage((payload) => {
        // notification data receive here, use it however you want
        // keep in mind if message receive here, it will not notify in background

        console.log("in app notify ", payload);
        const notificationTitle = payload.notification.title;
        const notificationOptions = {
          body: payload.notification.body,
          icon: "https://portal.smartschoolhub.net/icons/120.png",
          sound: "https://portal.smartschoolhub.net/asset/sound/verified.mp3",
        };

        //var notification = new Notification(notificationTitle, notificationOptions);
        //console.log('Notification created:', notification)

        // Notification.requestPermission().then(permission => {
        //   if (permission === "granted") {
        //     new Notification(payload.notification.title, { body: payload.notification.body });
        //   }
        // });

        notificationDialog(
          payload.notification.title,
          payload.notification.body
        );
        successSound.play();
      });
    } catch (err) {
      console.log("eFCM initialization failed:", err);
    }
  }, 5000); // Adjust delay if needed
});

//STARTERS
collapseSidebar();
getCurrentSession();
getSchoolDetails();
loadSchoolColor();
if (
  !window.location.href.includes("portal-subscription") &&
  localStorage["token"] != null
) {
  checkPortalSubscription();
}

// VAR
var result_list = {};
var session_list = {};

// if(!window.location.href.includes("portal-subcription")){
//   checkPortalSubscription();
// }

function changeLogo() {
  document.getElementById("logo").innerHTML =
    document.getElementById("logo").innerHTML != ""
      ? ""
      : `<h1 style="font-weight: bold; font-family: Rowdies; color:white;">
      <i style="color: white; " class="fas fa-graduation-cap fa-xs"></i> SSHUB </h1>`;
}

function formatNumber(number) {
  console.log("NUMBER: " + number);
  return number.toLocaleString(
    undefined, // leave undefined to use the visitor's browser
    // locale or a string like 'en-US' to override it.
    { minimumFractionDigits: 0 }
  );
}

async function signIn() {
  var id = document.getElementById("id").value;
  var password = document.getElementById("password").value;
  if (id != "" && password != "") {
    // PUSH TO API
    document.getElementById("signin").innerHTML = `<i
    class="fa fa-spinner fa-spin"></i> Processing ...`;
    fetch(ip + "/api/admin/signin", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
      },
      body: JSON.stringify({
        id: id,
        password: password,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then(async (data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          localStorage.setItem("user_data", JSON.stringify(data));
          localStorage.setItem("token", data.token);
          parent.getStoredCredential();
          username = JSON.parse(localStorage["user_data"]).data.username;
          localStorage.setItem("username", username);
          localStorage.setItem("user_id", username);

          //REGISTER USER DEVICE
          //deviceToken = await initFirebaseMessagingRegistration();

          // Get or initialize device token
          const deviceToken = localStorage.getItem("sshub_fcm_token") || null;
          const needsRegistration =
            localStorage.getItem("register_device") == "1";

          // Register new/changed token
          if (!deviceToken || data.data.device_token != deviceToken) {
            if (!needsRegistration) {
              console.log("Registering device token...");
              console.log("Old Device token:", data.data.device_token);
              console.log("sshub_fcm_token", deviceToken);

              localStorage.setItem("register_device", "1");
              errortoast("Device not registered.");

              // alert("Flagged to register Device token: " + deviceToken + " --- " + data.data.device_token + " ---" + needsRegistration);
            }
          }

          // Send token to server if registered
          if (deviceToken && needsRegistration) {
            // alert("About to register Device token: " + deviceToken + " --- " + data.data.device_token + " ---" + needsRegistration);
            try {
              const userType = "ADMIN";
              await sendTokenToServer(deviceToken, userType, data.data.id);
              localStorage.setItem("register_device", "0"); // Mark as completed
            } catch (error) {
              console.error("Failed to register token:", error);
              // Consider keeping register_device=1 to retry later
            }
          }

          if (username.includes("SECURITY")) {
            setTimeout(function () {
              window.location.href = "student-attendance.html";
            }, 1000);
          } else {
            setTimeout(function () {
              window.location.href = "dashboard.html";
            }, 1000);
          }
        } else {
          errortoast("<b>" + data.message + "</b>");
        }

        document.getElementById("signin").innerHTML = `Sign In`;
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that no field is empty.</b>");
  }
}

function reAuth() {
  var id = localStorage["user_id"];
  var password = document.getElementById("password").value;
  if (id != "" && password != "") {
    // PUSH TO API
    document.getElementById("signin").innerHTML = `<i
    class="fa fa-spinner fa-spin"></i> Processing ...`;
    fetch(ip + "/api/admin/signin", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
      },
      body: JSON.stringify({
        id: id,
        password: password,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>Welcome back, </b>" + localStorage["username"]);
          localStorage.setItem("user_data", JSON.stringify(data));
          localStorage.setItem("token", data.token);
          parent.getStoredCredential();
          username = JSON.parse(localStorage["user_data"]).data.username;
          localStorage.setItem("username", username);
          localStorage.setItem("user_id", username);
          setTimeout(function () {
            parent.$("#authenticationModal").modal("hide");
            parent.document.getElementById("authenticationModal").remove();
          }, 1000);
        } else {
          errortoast(data.message);
        }
        document.getElementById("signin").innerHTML = `Sign In`;
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that no field is empty.</b>");
  }
}

function loadDashBoardInformation() {
  document.getElementById("user_name").innerHTML = `<b>${
    JSON.parse(localStorage["user_data"]).data.username
  }</b>`;
  document.getElementById("user_name1").innerHTML = `<b>${
    JSON.parse(localStorage["user_data"]).data.username
  }</b>`;
}

function getCurrentSession() {
  fetch(ip + "/api/general/current-session", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      if (data.success) {
        localStorage.setItem("current_session", data["session"].session);
        localStorage.setItem("current_term", data["session"].term);
        document.getElementById(
          "session_term"
        ).innerHTML = `<div id="" class="item-number"><span class="counter"
            >${data["session"].session} - ${data["session"].term}</span></div>`;
      } else {
        document.getElementById(
          "session_term"
        ).innerHTML = `<div id="" class="item-number"><span class="counter"
            >Session not set !</span></div>`;

        alert(data.message);
      }
    })
    .catch((err) => console.log(err));
}

function loadSideNav(page) {
  username = JSON.parse(localStorage["user_data"]).data.username;

  if (username.includes("SECURITY")) {
    document.getElementById("side_nav").innerHTML = `
    <ul class="nav nav-sidebar-menu sidebar-toggle-view">
  
    <li class="nav-item">
        <a   id="student-attendance" href="student-attendance.html" class="nav-link"> <i class="fas fa-chart-line"></i></i>
        <span>Student Attendance</span></a>
    </li>

    <li class="nav-item">
        <a   id="teacher-attendance" href="teacher-attendance.html" class="nav-link"> <i class="fas fa-chart-line"></i></i>
        <span>Staff Attendance</span></a>
    </li>

    <li class="nav-item">
        <a  onclick="goTo('')" href="#" class="nav-link"><i class="flaticon-turn-off"></i><span>Log
                Out</span></a>
    </li>

    
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <!-- <li class="nav-item">
        <a  href="" class="nav-link"><i class=""></i><span></span></a>
    </li>
    <li class="nav-item">
        <a  href="" class="nav-link"><i class=""></i><span></span></a>
    </li> -->


</ul>
    
    
    
    `;
  } else if (username.includes("PRINCIPAL")) {
    document.getElementById("side_nav").innerHTML = `
    <ul class="nav nav-sidebar-menu sidebar-toggle-view">
    <li class="nav-item">
        <a  id="dashboard" href="dashboard.html" class="nav-link"><i
                class="flaticon-dashboard"></i><span>Dashboard</span></a>
    </li>

    <li class="nav-item">
        <a    id="students" href="students.html" class="nav-link"><i class="flaticon-classmates"></i><span>Student Management</span></a>
    </li>

    <li class="nav-item">
        <a   id="teachers" href="teachers.html" class="nav-link"> <i class="flaticon-multiple-users-silhouette"></i>
        <span>Staff Management</span></a>
    </li>

    <li class="nav-item">
          <a   id="class" href="class.html" class="nav-link"> <i class="fas fa-plus"></i>
          <span>Class Management</span></a>
    </li>

    <li class="nav-item">
          <a   id="subject" href="subject.html" class="nav-link"> <i class="fas fa-plus"></i>
          <span>Subject Management</span></a>
    </li>

    <li class="nav-item">
        <a    id="subject-registration" href="subject-registration.html" class="nav-link"><i class="fas fa-clipboard-list"></i><span>Subject Registration</span></a>
    </li>

    <li class="nav-item">
          <a   id="lesson-plan" href="lesson-plan-management.html" class="nav-link"> <i class="fas fa-plus"></i>
          <span>Lesson Management</span></a>
    </li>

    <li class="nav-item">
        <a   id="student-attendance" href="student-attendance.html" class="nav-link"> <i class="fas fa-chart-line"></i></i>
        <span>Student Attendance</span></a>
    </li>

    <li class="nav-item">
        <a   id="teacher-attendance" href="teacher-attendance.html" class="nav-link"> <i class="fas fa-chart-line"></i></i>
        <span>Staff Attendance</span></a>
    </li>

  
    <li class="nav-item">
        <a   id="grade-settings" href="grade-settings.html" class="nav-link"> <i class="fas fa-tools"></i></i>
        <span>Grade Settings</span></a>
    </li>

    <li class="nav-item">
        <a   id="transcript" href="student-transcript.html" class="nav-link"> <i class="fas fa-poll"></i></i>
        <span>Student Transcript</span></a>
    </li>

    <li class="nav-item">
        <a  onclick="goTo('upload-result.html')"  id="result" href="#" class="nav-link"><i class="fas fa-file-upload"></i></i><span>Broadsheet / Result</span></a>
    </li>


    
    <li class="nav-item">
        <a   id="change-password" href="#?change-password.html" class="nav-link"><i
                class="flaticon-settings"></i><span>Change Password</span></a>
    </li>

    <li class="nav-item">
        <a  onclick="goTo('')" href="#" class="nav-link"><i class="flaticon-turn-off"></i><span>Log
                Out</span></a>
    </li>

    <!-- <li class="nav-item">
      <a  style="cursor: pointer; color:white" id="" onclick="window.parent.location.assign('${
        domain + "/bursary/dashboard.html"
      }')" class="nav-link"><span><b>GOTO BURSARY</b></span></a>
    </li> !-->
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <!-- <li class="nav-item">
        <a  href="" class="nav-link"><i class=""></i><span></span></a>
    </li>
    <li class="nav-item">
        <a  href="" class="nav-link"><i class=""></i><span></span></a>
    </li> -->


</ul>
    
    
    
    `;
  } else {
    document.getElementById("side_nav").innerHTML = `
    <ul class="nav nav-sidebar-menu sidebar-toggle-view">
    <li class="nav-item">
        <a  id="dashboard" href="dashboard.html" class="nav-link"><i
                class="flaticon-dashboard"></i><span>Dashboard</span></a>
    </li>

    <li class="nav-item">
        <a    id="students" href="students.html" class="nav-link"><i class="flaticon-classmates"></i><span>Student Management</span></a>
    </li>

    <li class="nav-item">
        <a   id="teachers" href="teachers.html" class="nav-link"> <i class="flaticon-multiple-users-silhouette"></i>
        <span>Staff Management</span></a>
    </li>

    <li class="nav-item">
          <a   id="class" href="class.html" class="nav-link"> <i class="fas fa-plus"></i>
          <span>Class Management</span></a>
    </li>

    <li class="nav-item">
          <a   id="subject" href="subject.html" class="nav-link"> <i class="fas fa-plus"></i>
          <span>Subject Management</span></a>
    </li>

    <li class="nav-item">
        <a    id="subject-registration" href="subject-registration.html" class="nav-link"><i class="fas fa-clipboard-list"></i><span>Subject Registration</span></a>
    </li>

    <li class="nav-item">
          <a   id="lesson-plan" href="lesson-plan-management.html" class="nav-link"> <i class="fas fa-plus"></i>
          <span>Lesson Management</span></a>
    </li>

    <li class="nav-item">
          <a   id="session-management" href="session-management.html" class="nav-link"> <i class="fas fa-tasks"></i>
          <span>Session Management</span></a>
    </li>

    <li class="nav-item">
        <a   id="card-generator" href="card-generator.html" class="nav-link"> <i
        class="fas fa-id-card"></i>
        <span>ID Card Generator</span></a>
    </li>

    <li class="nav-item">
        <a   id="student-attendance" href="student-attendance.html" class="nav-link"> <i class="fas fa-chart-line"></i></i>
        <span>Student Attendance</span></a>
    </li>

    <li class="nav-item">
        <a   id="teacher-attendance" href="teacher-attendance.html" class="nav-link"> <i class="fas fa-chart-line"></i></i>
        <span>Staff Attendance</span></a>
    </li>

  
    <li class="nav-item">
        <a   id="grade-settings" href="grade-settings.html" class="nav-link"> <i class="fas fa-tools"></i></i>
        <span>Grade Settings</span></a>
    </li>

    <li class="nav-item">
        <a   id="transcript" href="student-transcript.html" class="nav-link"> <i class="fas fa-poll"></i></i>
        <span>Student Transcript</span></a>
    </li>

    <li class="nav-item">
        <a  onclick="goTo('upload-result.html')"  id="result" href="#" class="nav-link"><i class="fas fa-file-upload"></i></i><span>Broadsheet / Result</span></a>
    </li>


    <li class="nav-item">
        <a   id="control-panel" href="control-panel.html" class="nav-link"> <i class="flaticon-settings-work-tool"></i></i>
        <span>Control Panel</span></a>
    </li>

    <li class="nav-item">
        <a   id="inventory" href="inventory.html" class="nav-link"><i class="fas fa-box-open"></i>
        <span>Inventory <small><sup><span style="color:white" class="badge bg-success"><b>NEW</b></span></sup></small></span></a>
    </li>

    <li class="nav-item">
        <a  id="portal-subscription" href="portal-subscription.html" class="nav-link"><i class="fa fa-wrench" aria-hidden="true"></i><span>Portal Subscription</span></a>
    </li>

    <li class="nav-item">
        <a   id="events-timetable" href="#?events.html" class="nav-link"><i
                class="flaticon-calendar"></i><span>Events <sup><small>Coming Soon ...</small></sup></span></a>
    </li>

    <li class="nav-item">
        <a   id="create-notification" href="#?create-notification.html" class="nav-link"><i class="far fa-bell"></i>
        <span>Notification <sup><small>Coming Soon ...</small></sup></span></a>
    </li>

    <li class="nav-item">
        <a   id="change-password" href="#?change-password.html" class="nav-link"><i
                class="flaticon-settings"></i><span>Change Password</span></a>
    </li>

    <li class="nav-item">
        <a  onclick="goTo('')" href="#" class="nav-link"><i class="flaticon-turn-off"></i><span>Log
                Out</span></a>
    </li>

    <!-- <li class="nav-item">
      <a  style="cursor: pointer; color:white" id="" onclick="window.parent.location.assign('${
        domain + "/bursary/dashboard.html"
      }')" class="nav-link"><span><b>GOTO BURSARY</b></span></a>
    </li> !-->
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <a  href="" class="nav-link"><i class=""></i><span></span></a>
    <!-- <li class="nav-item">
        <a  href="" class="nav-link"><i class=""></i><span></span></a>
    </li>
    <li class="nav-item">
        <a  href="" class="nav-link"><i class=""></i><span></span></a>
    </li> -->


</ul>
    
    
    
    `;
  }

  document.getElementById(page).className += " menu-active";
}

function goTo(page) {
  if (page == "") {
    school = localStorage["school"];
    school_logo = localStorage["school_logo"];
    device_token = localStorage["sshub_fcm_token"];
    register_device = localStorage["register_device"];

    localStorage.clear();
    localStorage.setItem("school", school);
    localStorage.setItem("school_logo", school_logo);
    localStorage.setItem("sshub_fcm_token", device_token);
    localStorage.setItem("register_device", register_device);

    window.parent.location.assign(domain);
    return 0;
  }
  window.parent.location.assign(domain + "/admin/" + page);
}

function reloadEditFrame() {
  var iframe = document.getElementById("edit_frame");
  temp = iframe.src;
  iframe.src = "";
  iframe.src = temp;
}

function reloadFrame(frame, new_page = "") {
  var iframe = document.getElementById(frame);
  temp = iframe.src;
  iframe.src = "";
  iframe.src = new_page != "" ? new_page : temp;
}

// TEACHER
function getAllTeacherForClass() {
  fetch(ip + "/api/admin/all-teacher", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      for (i in data) {
        if (data[i].profile_status == "DISABLED") {
          continue;
        }
        if (data[i].assigned_class == null) {
          document.getElementById(
            "class_teacher"
          ).innerHTML += `<option value="${data[i].id}">${
            data[i].title + " " + data[i].first_name + " " + data[i].last_name
          }</option>`;
        } else {
          document.getElementById(
            "class_teacher"
          ).innerHTML += `<option value="${data[i].id}">${
            data[i].title + " " + data[i].first_name + " " + data[i].last_name
          }<p style='color:green'> (${data[i].assigned_class.class_name}
            Already Assigned)</p></option>`;
        }
      }
    })
    .catch((err) => console.log(err));
}

function getAllTeacherForDropDown() {
  fetch(ip + "/api/admin/all-teacher", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      for (i in data) {
        if (data[i].profile_status == "DISABLED") {
          continue;
        }
        document.getElementById("teacher").innerHTML += `<option value="${
          data[i].id
        }">${
          data[i].title + " " + data[i].first_name + " " + data[i].last_name
        }</option>`;
      }
    })
    .catch((err) => console.log(err));
}

function getAllTeacherForTable() {
  fetch(ip + "/api/admin/all-teacher", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      console.log(data);
      document.getElementById("teacher_table").innerHTML = ``;
      var c = 1;
      for (i in data) {
        document.getElementById("teacher_table").innerHTML += `
        <tr class='${c % 2 == 0 ? "even" : "odd"}'>
    
        <td>${c}.</td>
        <td>${data[i].teacher_id}</td>
        <td>${
          data[i].title + " " + data[i].first_name + " " + data[i].last_name
        }</td>
        <td>${data[i].gender}</td>
        <td class="text-white">${
          data[i].profile_status == "ENABLED"
            ? `<span class="badge bg-success"><b>ENABLED</b></span>`
            : `<span class="badge bg-danger"><b>DISABLED</b></span>`
        }</td>
        <td>
        <a  onmouseover="viewTeacher(${JSON.stringify(data[i])
          .replace(/'/g, "")
          .replace(
            /"/g,
            "'"
          )})" class="btn btn-primary text-white" data-bs-toggle="modal"
                                                data-bs-target="#viewModal"><i class="fas fa-eye"></i> </a>
        <a  onmouseover="reloadEditFrame(); editTeacher(${JSON.stringify(
          data[i]
        ).replace(/"/g, "'")})" class="btn btn-warning" data-bs-toggle="modal"
        data-bs-target="#editModal"><i class="fas fa-edit"></i></a>
    
        
        <a  onclick="updateTeacherProfileStatus(${
          data[i].id
        })" class="btn gradient-orange-peel"><i
            class='${
              data[i].profile_status == "ENABLED"
                ? "fas fa-lock"
                : "fas fa-unlock-alt"
            }'></i></a>  
            
        <a  onclick="viewStaffIDCard(${JSON.stringify(data[i])
          .replace(/'/g, "")
          .replace(/"/g, "'")})" class="btn btn-secondary text-white">
          <i class="fas fa-id-card"></i>
               </a> 
        
        <a  onclick="resetAccount('STAFF','${
          data[i].teacher_id
        }')" class="btn btn-success text-white">
        <i class="fas fa-sync-alt"></i>
                </a>
        </td>
    
    </tr>`;
        c = c + 1;
      }
      paginateTable();
    })
    .catch((err) => console.log(err));
}

function getAllStaff() {
  return fetch(ip + "/api/admin/all-teacher", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      return data;
    })
    .catch((err) => console.log(err));
}

function viewTeacher(json) {
  // IMAGE URL
  url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/staff/" +
    json.teacher_id +
    `.png?timestamp=${timestamp}`;
  document.getElementById("imagePreview").style.backgroundImage = `url(${url})`;

  document.getElementById("title").value = json.title;
  document.getElementById("first_name").value = json.first_name;
  document.getElementById("middle_name").value = json.middle_name;
  document.getElementById("last_name").value = json.last_name;
  document.getElementById("gender").value = json.gender;
  document.getElementById("teacher_phone").value = json.phone;
  document.getElementById("teacher_email").value = json.email;
  document.getElementById("religion").value = json.religion;
  document.getElementById("dob").value = json.dob;
  document.getElementById("joining_date").value = json.joining_date;
  document.getElementById("assigned_class").value =
    json.assigned_class != null
      ? json.assigned_class.class_name
      : "NO CLASS ASSIGNED";
  document.getElementById("home_address").value = json.home_address;
  document.getElementById("state").value = json.state;
  document.getElementById("qualification").value = json.qualification;
}

function getTeacherDetails() {
  json = JSON.parse(localStorage["editTeacher"]);
  console.log(json);

  // IMAGE URL
  url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/staff/" +
    json.teacher_id +
    `.png?timestamp=${timestamp}`;
  document.getElementById("imagePreview").style.backgroundImage = `url(${url})`;

  document.getElementById("title").innerHTML =
    `<option value="${json.title}">${json.title}</option>` +
    document.getElementById("title").innerHTML;

  document.getElementById("first_name").value = json.first_name;
  document.getElementById("middle_name").value = json.middle_name;
  document.getElementById("last_name").value = json.last_name;

  document.getElementById("gender").innerHTML =
    `<option value="${json.gender}">${json.gender}</option>` +
    document.getElementById("gender").innerHTML;

  document.getElementById("teacher_phone").value = json.phone;
  document.getElementById("teacher_email").value = json.email;

  document.getElementById("religion").innerHTML =
    `<option value="${json.religion}">${json.religion}</option>` +
    document.getElementById("religion").innerHTML;

  document.getElementById("dob").value = json.dob;
  document.getElementById("joining_date").value = json.joining_date;
  document.getElementById("home_address").value = json.home_address;

  document.getElementById("state").innerHTML =
    `<option value="${json.state}">${json.state}</option>` +
    document.getElementById("state").innerHTML;

  document.getElementById("qualification").value = json.qualification;

  // SIGNATURE AND HEAD/PRINCIPAL
  if (document.getElementById("is_principal")) {
    document.getElementById("is_principal").checked =
      Number(json.is_principal) === 1;
    loadStaffSignature(json.id);
  }
}

function editTeacher(json) {
  localStorage.setItem("editTeacher", JSON.stringify(json));
}

function createTeacher() {
  var title = document.getElementById("title").value;
  var first_name = document.getElementById("first_name").value;
  var middle_name = document.getElementById("middle_name").value;
  var last_name = document.getElementById("last_name").value;
  var gender = document.getElementById("gender").value;
  var teacher_phone = document.getElementById("teacher_phone").value;
  var teacher_email = document.getElementById("teacher_email").value;
  var dob = document.getElementById("dob").value;
  var religion = document.getElementById("religion").value;
  var joining_date = document.getElementById("joining_date").value;
  var home_address = document.getElementById("home_address").value;
  var state = document.getElementById("state").value.toUpperCase();
  var qualification = document.getElementById("qualification").value;

  if (
    title != "" &&
    first_name != "" &&
    last_name != "" &&
    gender != "" &&
    teacher_phone != "" &&
    dob != "" &&
    religion != "" &&
    joining_date != "" &&
    home_address != "" &&
    state != ""
  ) {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/create-teacher", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        title: title,
        first_name: first_name,
        last_name: last_name,
        middle_name: middle_name,
        gender: gender,
        teacher_email: teacher_email,
        teacher_phone: teacher_phone,
        dob: dob,
        religion: religion,
        joining_date: joining_date,
        home_address: home_address,
        state: state,
        qualification: qualification,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            parent.getAllTeacherForTable();
            parent.$("#modalYT").modal("hide");
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that no field is empty.</b>");
  }
}

function updateTeacher() {
  var title = document.getElementById("title").value;
  var first_name = document.getElementById("first_name").value;
  var middle_name = document.getElementById("middle_name").value;
  var last_name = document.getElementById("last_name").value;
  var gender = document.getElementById("gender").value;
  var teacher_phone = document.getElementById("teacher_phone").value;
  var teacher_email = document.getElementById("teacher_email").value;
  var dob = document.getElementById("dob").value;
  var religion = document.getElementById("religion").value;
  var joining_date = document.getElementById("joining_date").value;
  var home_address = document.getElementById("home_address").value;
  var state = document.getElementById("state").value.toUpperCase();
  var qualification = document.getElementById("qualification").value;

  if (
    title != "" &&
    first_name != "" &&
    last_name != "" &&
    gender != "" &&
    teacher_phone != "" &&
    dob != "" &&
    religion != "" &&
    joining_date != "" &&
    home_address != "" &&
    state != ""
  ) {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/edit-teacher", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        teacher_id: JSON.parse(localStorage["editTeacher"]).id,
        title: title,
        first_name: first_name,
        last_name: last_name,
        middle_name: middle_name,
        gender: gender,
        teacher_email: teacher_email,
        teacher_phone: teacher_phone,
        dob: dob,
        religion: religion,
        joining_date: joining_date,
        home_address: home_address,
        state: state,
        qualification: qualification,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            parent.getAllTeacherForTable();
            parent.$("#editModal").modal("hide");
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that no field is empty.</b>");
  }
}

function updateTeacherProfileStatus(id) {
  if (!confirm("You are about to change this Staff's profile status?")) {
    return 0;
  }
  // PUSH TO API
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/update-teacher-profilestatus/" + id, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        // setTimeout(function () {
        getAllTeacherForTable();
        // }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function deleteTeacher(id) {
  if (!confirm("You are about to delete this Staff ?")) {
    return 0;
  }

  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/delete-teacher/" + id, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        // setTimeout(function () {
        getAllTeacherForTable();
        // }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function searchTeacher(search_data) {
  fetch(ip + "/api/admin/search-teacher/" + search_data, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      console.log(data);

      var c = 1;

      if (data.length > 0) {
        document.getElementById("teacher_table").innerHTML = ``;
        var c = 1;
        for (i in data) {
          if (c % 2 == 0) {
            if (data[i].profile_status == "ENABLED") {
              document.getElementById("teacher_table").innerHTML += `
              <tr class="even">
    
              <td>${c}.</td>
              <td>${data[i].teacher_id}</td>
              <td>${
                data[i].title +
                " " +
                data[i].first_name +
                " " +
                data[i].last_name
              }</td>
              <td>${data[i].gender}</td>
              <td class="text-white"><span class="badge bg-success"><b>ENABLED</b></span></td>
             
              <td>
              <a  onmouseover="viewTeacher(${JSON.stringify(data[i])
                .replace(/'/g, "")
                .replace(
                  /"/g,
                  "'"
                )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                      data-bs-target="#viewModal"><i class="fas fa-eye"></i> View</a>
              <a  onmouseover="reloadEditFrame(); editTeacher(${JSON.stringify(
                data[i]
              )
                .replace(/'/g, "")
                .replace(
                  /"/g,
                  "'"
                )})" class="btn btn-warning" data-bs-toggle="modal"
              data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
  
              
              <a  onclick="updateTeacherProfileStatus(${
                data[i].id
              })" class="btn gradient-orange-peel"><i
                  class="fas fa-lock"></i> Disable</a>  
  
              <a  onclick="viewStaffIDCard(${JSON.stringify(data[i])
                .replace(/'/g, "")
                .replace(/"/g, "'")})" class="btn btn-secondary text-white"><i
                          class="fas fa-id-card"></i>
                      ID Card</a> 
              
              <a  onclick="deleteTeacher(${
                data[i].id
              })" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td>
    
          <tr>`;
            } else {
              document.getElementById("teacher_table").innerHTML += `
              <tr class="even">
    
              <td>${c}.</td>
              <td>${data[i].teacher_id}</td>
              <td>${
                data[i].title +
                " " +
                data[i].first_name +
                " " +
                data[i].last_name
              }</td>
              <td>${data[i].gender}</td>
              <td class="text-white"><span class="badge bg-danger"><b>DISABLED</b></span></td>
              
              <td>
              <a  onmouseover="viewTeacher(${JSON.stringify(data[i])
                .replace(/'/g, "")
                .replace(
                  /"/g,
                  "'"
                )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                      data-bs-target="#viewModal"><i class="fas fa-eye"></i> View</a>
              <a  onmouseover="reloadEditFrame(); editTeacher(${JSON.stringify(
                data[i]
              )
                .replace(/'/g, "")
                .replace(
                  /"/g,
                  "'"
                )})" class="btn btn-warning" data-bs-toggle="modal"
              data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
  
              
              <a  onclick="updateTeacherProfileStatus(${
                data[i].id
              })" href="#" class="btn gradient-orange-peel"><i class="fas fa-unlock-alt"></i> Enable</a>  
  
              <a  onclick="viewStaffIDCard(${JSON.stringify(data[i])
                .replace(/'/g, "")
                .replace(/"/g, "'")})" class="btn btn-secondary text-white"><i
                          class="fas fa-id-card"></i>
                      ID Card</a>
              
              <a  onclick="deleteTeacher(${
                data[i].id
              })" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td>
    
          <tr>`;
            }
          } else {
            if (data[i].profile_status == "ENABLED") {
              document.getElementById("teacher_table").innerHTML += `
              <tr class="odd">
    
              <td>${c}.</td>
              <td>${data[i].teacher_id}</td>
              <td>${
                data[i].title +
                " " +
                data[i].first_name +
                " " +
                data[i].last_name
              }</td>
              <td>${data[i].gender}</td>
              <td class="text-white"><span class="badge bg-success"><b>ENABLED</b></span></td>
              
              <td>
              <a  onmouseover="viewTeacher(${JSON.stringify(data[i])
                .replace(/'/g, "")
                .replace(
                  /"/g,
                  "'"
                )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                      data-bs-target="#viewModal"><i class="fas fa-eye"></i> View</a>
              <a  onmouseover="reloadEditFrame(); editTeacher(${JSON.stringify(
                data[i]
              )
                .replace(/'/g, "")
                .replace(
                  /"/g,
                  "'"
                )})" class="btn btn-warning" data-bs-toggle="modal"
              data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
  
              
              <a  onclick="updateTeacherProfileStatus(${
                data[i].id
              })" href="#" class="btn gradient-orange-peel"><i
                  class="fas fa-lock"></i> Disable</a>  
              
              <a  onclick="viewStaffIDCard(${JSON.stringify(data[i])
                .replace(/'/g, "")
                .replace(/"/g, "'")})" class="btn btn-secondary text-white"><i
                          class="fas fa-id-card"></i>
                      ID Card</a>    
              
              <a  onclick="deleteTeacher(${
                data[i].id
              })" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td>
    
          <tr>`;
            } else {
              document.getElementById("teacher_table").innerHTML += `
              <tr class="odd">
    
              <td>${c}.</td>
              <td>${data[i].teacher_id}</td>
              <td>${
                data[i].title +
                " " +
                data[i].first_name +
                " " +
                data[i].last_name
              }</td>
              <td>${data[i].gender}</td>
              <td class="text-white"><span class="badge bg-danger"><b>DISABLED</b></span></td>
              
              <td>
              <a  onmouseover="viewTeacher(${JSON.stringify(data[i])
                .replace(/'/g, "")
                .replace(
                  /"/g,
                  "'"
                )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                      data-bs-target="#viewModal"><i class="fas fa-eye"></i> View</a>
              <a  onmouseover="reloadEditFrame(); editTeacher(${JSON.stringify(
                data[i]
              )
                .replace(/'/g, "")
                .replace(
                  /"/g,
                  "'"
                )})" class="btn btn-warning" data-bs-toggle="modal"
              data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
  
              
              <a  onclick="updateTeacherProfileStatus(${
                data[i].id
              })" href="#" class="btn gradient-orange-peel"><i class="fas fa-unlock-alt"></i> Enable</a>  
  
              <a  onclick="viewStaffIDCard(${JSON.stringify(data[i])
                .replace(/'/g, "")
                .replace(/"/g, "'")})" class="btn btn-secondary text-white"><i
                          class="fas fa-id-card"></i>
                      ID Card</a>
              
              <a  onclick="deleteTeacher(${
                data[i].id
              })" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td>
    
          <tr>`;
            }
          }

          c = c + 1;
        }
      } else {
        errortoast("<b>Teacher not found</b>");
      }
    })
    .catch((err) => console.log(err));
}

// EXPORT LIST
function exportStaffList() {
  // PUSH TO API
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/staff/export-list", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.blob();
    })

    .then((blob) => {
      var url = window.URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "staff-list.xlsx";
      document.body.appendChild(a); // we need to append the element to the dom -> otherwise it will not work in firefox
      a.click();
      a.remove(); //afterwards we remove the element again
    })
    .catch((err) => console.log(err));
}

// STUDENT
function getAllStudentForTable() {
  fetch(ip + "/api/admin/all-student", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      document.getElementById("student_table").innerHTML = ``;
      var c = 1;
      if (data.length > 0) {
        for (i in data) {
          document.getElementById("student_table").innerHTML += `
          <tr class='${c % 2 == 0 ? "even" : "odd"}'>
      
          <td>${c}.</td>
          <td>${data[i].student_id}</td>
          <td>${data[i].first_name + " " + data[i].last_name}</td>
          <td>${data[i].gender}</td>
          <td class="text-white">${
            data[i].profile_status == "ENABLED"
              ? `<span class="badge bg-success"><b>ENABLED</b></span>`
              : `<span class="badge bg-danger"><b>DISABLED</b></span>`
          }</td>
          <td>${
            data[i].class == null ? `GRADUATED` : data[i].class.class_name
          }</td>
          <td>
          <a  onmouseover="viewStudent(${JSON.stringify(data[i])
            .replace(/'/g, "")
            .replace(
              /"/g,
              "'"
            )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                  data-bs-target="#viewModal"><i class="fas fa-eye"></i> </a>
          <a  onclick ="reloadEditFrame(); editStudent(${JSON.stringify(data[i])
            .replace(/'/g, "")
            .replace(
              /"/g,
              "'"
            )})" class="btn btn-warning" data-bs-toggle="modal"
          data-bs-target="#editModal"><i class="fas fa-edit"></i></a>
      
          
          <a   onclick="updateStudentProfileStatus(${
            data[i].id
          })" class="btn gradient-orange-peel"><i
              class='${
                data[i].profile_status == "ENABLED"
                  ? "fas fa-lock"
                  : "fas fa-unlock-alt"
              }'></i></a>  
              
          <a  onclick="viewStudentIDCard(${JSON.stringify(data[i])
            .replace(/'/g, "")
            .replace(/"/g, "'")})" class="btn btn-secondary text-white">
            <i class="fas fa-id-card"></i>
                 </a> 
          
          <a  onclick="resetAccount('STUDENT','${
            data[i].student_id
          }')" class="btn btn-success text-white">
          <i class="fas fa-sync-alt"></i>
                  </a>
          </td>
      
      </tr>`;

          c = c + 1;
        }
      } else {
        document.getElementById(
          "student_table"
        ).innerHTML = `<h4 style="text-align:center;">NO RECORD FOUND</h4>`;
      }
      paginateTable();
    })
    .catch((err) => console.log(err));
}

function getAllStudent() {
  return fetch(ip + "/api/admin/all-student", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      return data;
    })
    .catch((err) => console.log(err));
}

function getAllStudentForDropDown(class_id) {
  openSpinnerModal("Fetch student ");
  fetch(ip + "/api/admin/all-student", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      removeSpinnerModal();
      console.log(data);
      document.getElementById("student").innerHTML = ``;
      if (data.length > 0) {
        document.getElementById(
          "student"
        ).innerHTML = `<option value="">Select student for registration </option>`;
        for (i in data) {
          student_class =
            data[i].class == null ? `GRADUATED` : data[i].class.id;
          if (student_class != class_id) {
            continue;
          }
          document.getElementById("student").innerHTML += `<option value="${
            data[i].id
          }">${data[i].first_name + " " + data[i].last_name}</option>`;
        }
      } else {
        document.getElementById(
          "student"
        ).innerHTML = ` <option value="">NO STUDENT FOUND IN THE SELECTED CLASS</option>`;
      }
    })
    .catch((err) => console.log(err));
}

function getAllStudentAndClassForDropDown() {
  openSpinnerModal("Fetch student ");
  fetch(ip + "/api/admin/all-student", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      removeSpinnerModal();
      console.log(data);
      document.getElementById("student").innerHTML = ``;
      if (data.length > 0) {
        document.getElementById(
          "student"
        ).innerHTML = `<option value="">Select student for registration </option>`;
        for (i in data) {
          student_class =
            data[i].class == null ? `GRADUATED` : data[i].class.id;
          if (
            student_class == "GRADUATED" ||
            data[i].profile_status == "DISABLED"
          ) {
            continue;
          }

          document.getElementById("student").innerHTML += `<option value="${
            data[i].id
          }">${
            data[i].first_name +
            " " +
            data[i].last_name +
            " (" +
            data[i].class.class_name +
            ")"
          }</option>`;
        }
      } else {
        document.getElementById(
          "student"
        ).innerHTML = ` <option value="">NO STUDENT FOUND IN THE SELECTED CLASS</option>`;
      }
    })
    .catch((err) => console.log(err));
}

function viewStudent(json) {
  // IMAGE URL
  url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/student/" +
    json.student_id +
    `.png?timestamp=${timestamp}`;
  document.getElementById("imagePreview").style.backgroundImage = `url(${url})`;

  document.getElementById("first_name").value = json.first_name;
  document.getElementById("middle_name").value = json.middle_name;
  document.getElementById("last_name").value = json.last_name;
  document.getElementById("gender").value = json.gender;
  document.getElementById("religion").value = json.religion;
  document.getElementById("dob").value = json.dob;
  document.getElementById("joining_date").value = json.joining_date;
  document.getElementById("home_address").value = json.home_address;
  document.getElementById("state").value = json.state;
  document.getElementById("student_class").value = json.class.class_name;

  document.getElementById("guardian_name").value = json.guardian_name;
  document.getElementById("guardian_phone").value = json.guardian_phone;
  document.getElementById("guardian_email").value = json.guardian_email;
  document.getElementById("guardian_address").value = json.guardian_address;
}

function getStudentDetails() {
  json = JSON.parse(localStorage["editStudent"]);
  console.log(json);

  // IMAGE URL
  url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/student/" +
    json.student_id +
    `.png?timestamp=${timestamp}`;
  document.getElementById("imagePreview").style.backgroundImage = `url(${url})`;

  document.getElementById("first_name").value = json.first_name;
  document.getElementById("middle_name").value = json.middle_name;
  document.getElementById("last_name").value = json.last_name;

  document.getElementById("gender").innerHTML =
    `<option value="${json.gender}">${json.gender}</option>` +
    document.getElementById("gender").innerHTML;

  document.getElementById("religion").innerHTML =
    `<option value="${json.religion}">${json.religion}</option>` +
    document.getElementById("religion").innerHTML;

  document.getElementById("dob").value = json.dob;

  document.getElementById("joining_date").value = json.joining_date;

  // document.getElementById("joining_session").innerHTML =
  //   `<option value="${json.joining_session}">${json.joining_session}</option>` +
  //   document.getElementById("joining_session").innerHTML;

  document.getElementById("home_address").value = json.home_address;

  document.getElementById("state").innerHTML =
    `<option value="${json.state}">${json.state}</option>` +
    document.getElementById("state").innerHTML;

  document.getElementById("classes").innerHTML =
    `<option value="${json.class.id}">${json.class.class_name}</option>` +
    document.getElementById("classes").innerHTML;

  document.getElementById("guardian_name").value = json.guardian_name;
  document.getElementById("guardian_phone").value = json.guardian_phone;
  document.getElementById("guardian_email").value = json.guardian_email;
  document.getElementById("guardian_address").value = json.guardian_address;
}

function editStudent(json) {
  localStorage.setItem("editStudent", JSON.stringify(json));
}

function createStudent() {
  // CHECK IMAGE
  const input = document.getElementById("imageUpload");
  console.log(input.files);
  image = input.files;
  if (image.length < 1) {
    return alert("Please upload student picture !");
  }

  var first_name = document.getElementById("first_name").value;
  var middle_name = document.getElementById("middle_name").value;
  var last_name = document.getElementById("last_name").value;
  var gender = document.getElementById("gender").value;
  var dob = document.getElementById("dob").value;
  var religion = document.getElementById("religion").value;
  var joining_date = document.getElementById("joining_date").value;
  var home_address = document.getElementById("home_address").value;
  var state = document.getElementById("state").value.toUpperCase();
  var student_class = document.getElementById("classes").value;

  var guardian_name = document.getElementById("guardian_name").value;
  var guardian_phone = document.getElementById("guardian_phone").value;
  var guardian_email = document.getElementById("guardian_email").value;
  var guardian_address = document.getElementById("guardian_address").value;

  if (
    first_name != "" &&
    last_name != "" &&
    middle_name != "" &&
    gender != "" &&
    dob != "" &&
    religion != "" &&
    home_address != "" &&
    state != "" &&
    student_class != "" &&
    guardian_name != "" &&
    guardian_phone != "" &&
    guardian_address != ""
  ) {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/create-student", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        first_name: first_name,
        last_name: last_name,
        middle_name: middle_name,
        gender: gender,
        dob: dob,
        religion: religion,
        joining_date: joining_date,
        home_address: home_address,
        state: state,
        student_class: student_class,
        guardian_name: guardian_name,
        guardian_phone: guardian_phone,
        guardian_email: guardian_email,
        guardian_address: guardian_address,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        if (data.success) {
          //UPLOAD IMAGE WITH STUDENT ID RESPONSE
          uploadImage1(image[0], data.student_id);
        } else {
          toastr.remove();
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that no field is empty.</b>");
  }
}

// STUDENT RESULT
function viewStudentResult(data) {
  localStorage.setItem("student_result", JSON.stringify(data));
  window.parent.location.assign(domain + "/admin/transcript.html");
}

function getAllStudentForTranscript() {
  fetch(ip + "/api/admin/all-student", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      document.getElementById("student_table").innerHTML = ``;
      var c = 1;
      if (data.length > 0) {
        for (i in data) {
          student_class =
            data[i].class == null ? `GRADUATED` : data[i].class.id;
          // if (
          //   student_class !=
          //   JSON.parse(localStorage["user_data"]).data.assigned_class.id
          // ) {
          //   continue;
          // }
          document.getElementById("student_table").innerHTML += `
          <tr class='${c % 2 == 0 ? "even" : "odd"}'>
      
          <td>${c}.</td>
          <td>${data[i].student_id}</td>
          <td>${data[i].first_name + " " + data[i].last_name}</td>
          <td>${data[i].gender}</td>
          <td class="text-white">${
            data[i].can_access_transcript == "YES"
              ? `<span class="badge bg-success"><b>YES</b></span>`
              : `<span class="badge bg-danger"><b>NO</b></span>`
          }</td>
          <td>${
            data[i].class == null ? `GRADUATED` : data[i].class.class_name
          }</td>
          <td>
          <a  onmouseover="viewStudent(${JSON.stringify(data[i])
            .replace(/'/g, "")
            .replace(
              /"/g,
              "'"
            )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                  data-bs-target="#viewModal"><i class="fas fa-eye"></i> </a>

          <a   onclick="updateTranscriptAccess(${data[i].id})" class='${
            data[i].can_access_transcript == "YES"
              ? "btn btn-danger"
              : "btn btn-success"
          }'><i
              class='${
                data[i].can_access_transcript == "YES"
                  ? "fas fa-lock"
                  : "fas fa-unlock-alt"
              }'></i></a> 

          <a  onclick="viewStudentResult(${JSON.stringify(data[i])
            .replace(/'/g, "")
            .replace(
              /"/g,
              "'"
            )})" class="btn gradient-orange-peel text-black"><i
                      class="fas fa-poll"></i></a>
      </tr>`;

          c = c + 1;
        }
      } else {
        document.getElementById(
          "student_table"
        ).innerHTML = `<h4 style="text-align:center;">NO RECORD FOUND</h4>`;
      }
      paginateTable();
    })
    .catch((err) => console.log(err));
}

function getTranscript() {
  openSpinnerModal("Transcript");
  user_data = JSON.parse(localStorage["student_result"]);

  // IMAGE URL
  url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/student/" +
    user_data.student_id +
    `.png?timestamp=${timestamp}`;

  // SCHOOL LOGO URL
  school_logo_url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/school_logo.png";

  // SCHOOL_LOGO
  document.getElementById("school_logo").src = school_logo_url;

  // STUDENT_IMAGE
  document.getElementById("student_image").src = url;

  // POPULATE STUDENTS INFORMATION
  document.getElementById("full_name").innerHTML =
    "<b>" +
    user_data.last_name +
    "</b>" +
    " " +
    user_data.first_name +
    " " +
    user_data.middle_name;

  document.getElementById("student_id").innerHTML = user_data.student_id;
  document.getElementById("class_sector").innerHTML =
    user_data.class != null ? user_data.class.class_sector : `GRADUATED`;
  document.getElementById("school_details").innerHTML =
    localStorage["SCHOOL_NAME"] + "<br> " + localStorage["SCHOOL_ADDRESS"];

  // QR Generator
  var qrcode = new QRCode("verificationQR", {
    text: "STUDENT NUMBER",
    width: 128,
    height: 128,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });

  // CALL API THAT GET ALL SESSION
  fetch(ip + "/api/general/all-session/STD-" + user_data.id, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      // STORE IN AN ACCESIBLE LIST
      data.forEach((data) => {
        var term = {};
        if (session_list[data.session]) {
          session_list[data.session][data.term] = { loaded: false };
        } else {
          term[data.term] = { loaded: false };
          session_list[data.session] = term;
        }
      });

      // console.log("SESSION TERM :::::: ")
      // console.table(data);
      // console.log(session_list);

      // CREATE RESULT TEMPLATE
      if (Object.keys(session_list).length !== 0) {
        document.getElementById("result_div").innerHTML = ``;

        // LOOP THROUGH EACH SESSION AND TERM
        for (const session in session_list) {
          if (session_list.hasOwnProperty(session)) {
            for (const term in session_list[session]) {
              if (session_list[session].hasOwnProperty(term)) {
                // CREATE RESULT TEMPLATE
                document.getElementById("result_div").innerHTML += `
 <div id="result_${session}_${term}" name="result_${session}_${term}" class="container result_container" style="margin-bottom: 30px;">
 <div style="border:1px solid black; padding-bottom: 15px;" class="row">

     <div class="col-md-4">
         <div style="text-align: left;margin-top: 30px;margin-left: 50px;">
             <h6 style="font-size: 15px;">CLASS: <strong id="class_${session}_${term}"></strong></h6>
         </div>
     </div>
     <div class="col-md-4">
         <div style="text-align: left;margin-top: 30px;margin-left: 50px;">
             <h6 style="font-size: 15px;">SESSION: <strong>${session}</strong></h6>
         </div>
     </div>
     <div class="col-md-4">
         <div style="text-align: left;margin-top: 30px;margin-left: 50px;">
             <h6 style="font-size: 15px;">TERM: <strong>${term}</strong></h6>
         </div>
     </div>

     <!-- ATTTENDANCE -->
     <div style="margin-top: 15px;" class="container">
         <p><b>(A) ATTTENDANCE</b></p>
         <div class="row">
             <div class="col-md-12 table-responsive">
                 <table style="padding: 0%;" class="table table-sm">
                     <tbody>
                         <tr>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 No of times school
                                 opened
                             </td>
                             <td  id="opened_${session}_${term}"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>
                         <tr>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 No of times present
                             </td>
                             <td id="present_${session}_${term}"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>

                         <tr id="next_resumption_row_${session}_${term}" hidden>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 Next resumption date
                             </td>
                             <td id="next_resumption_date_${session}_${term}"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>
                         </tr>
                     </tbody>
                 </table>
             </div>

         </div>
     </div>

     <!-- ACADEMIC PERFORMANCE -->
     <div style="margin-top: 15px;" class="col-md-12 col-lg-12 col-xl-12">
         <p><b>(B) ACADEMIC PERFORMANCE</b></p>
         <div style="margin-top: 0px;">
             <div class="card">
                 <div class="card-body">
                     <!-- SCORE TABLE -->
                     <div class="table-responsive">
                         <table style="padding: 0%;" class="table table-sm">
                             <thead>
                                <tr>
                                     <th id="sn_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">S/NO</th>

                                     <th id="subject_header_${session}_${term}" style="font-size: 14px; text-align:center">SUBJECT</th>

                                     <th id="first_test_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">FIRST TEST</th>

                                     <th id="second_test_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">SECOND TEST</th>

                                     <th id="note_ass_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">NOTE/ASS</th>

                                     <th id="cbt_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">CBT</th>

                                     <th id="project_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">PROJECT</th>

                                     <th id="exam_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">EXAMINATION</th>

                                     <th id="total_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">TOTAL</th>

                                     ${
                                       term == "THIRD TERM"
                                         ? `
                                          <th id="first_term_header_${session}_${term}" class="vertical-header" style="font-size: 14px; color:green">FIRST TERM</th>

                                          <th id="second_term_header_${session}_${term}" class="vertical-header" style="font-size: 14px; color:green">SECOND TERM</th>

                                          <th id="third_term_header_${session}_${term}" class="vertical-header" style="font-size: 14px; color:green">THIRD TERM</th>

                                          <th id="mean_score_header_${session}_${term}" class="vertical-header" style="font-size: 14px; color:green">MEAN SCORE</th>
                                        
                                        `
                                         : ``
                                     }



                                     <th id="class_average_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">CLASS AVERAGE</th>

                                     <th id="class_lowest_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">CLASS LOWEST</th>

                                     <th id="class_highest_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">CLASS HIGHEST</th>

                                     <th id="position_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">POSITION</th>

                                     <th id="grade_header_${session}_${term}" class="vertical-header" style="font-size: 14px;">GRADE</th>

                                     <th id="remark_header_${session}_${term}" style="font-size: 14px; text-align:center">REMARK</th>
                                 </tr>
                             </thead>
                             <tbody id="scores_${session}_${term}">

                             
                             
                             </tbody>
                         </table>
                     </div>
                     <!-- POSITION AND PERCENTAGE -->
                     <div class="table-responsive">
                         <table class="table">
                             <thead>
                                 <tr>
                                     <th style="font-size: 13px;font-style: italic;">NO IN CLASS :
                                         <span id="no_student_${session}_${term}"></span>
                                     </th>
                                     <th style="font-size: 13px;font-style: italic;">CLASS POSITION :
                                         <span id="class_position_${session}_${term}"></span>
                                     </th>
                                     <th style="font-size: 13px;font-style: italic;">GRADE POSITION :
                                         <span id="grade_position_${session}_${term}"></span>
                                     </th>
                                     <th style="font-size: 13px;font-style: italic;">PERCENTAGE :
                                         <span id="percentage_${session}_${term}"></span>
                                     </th>
                                 </tr>
                             </thead>
                             <tbody style="font-size: 13px;">

                                 <tr style="font-size: 13px;">
                                     <td style="font-size: 13px;font-family: Open Sans, sans-serif;"
                                         colspan="6">
                                         <span style="font-weight: bold;">Class Teacher's
                                             Comment :
                                         </span>
                                         <font color="black"><b id="teacher_comment_${session}_${term}"></b></font>
                    <span id="teacher_signature_box_${session}_${term}" hidden style="float: right; font-weight: bold;">Signature : <img id="teacher_signature_${session}_${term}" alt="" style="width: 120px; height: 40px; object-fit: contain; object-position: left center; vertical-align: middle;" hidden><span id="teacher_signature_blank_${session}_${term}" style="display: inline-block; width: 120px; height: 40px; border-bottom: 1px solid #000; vertical-align: middle;"></span></span>
                                     </td>
                                 </tr>

                                 <tr style="font-size: 13px;">
                                     <td style="font-size: 13px;font-family: Open Sans, sans-serif;"
                                         colspan="6">
                                         <span style="font-weight: bold;">Head/Principal's
                                             Comment :
                                         </span>
                                         <font color="black"><b id="principal_comment_${session}_${term}" oninput="uploadPrincipalCommentDebouncer(this, '${session}', '${term}', '${user_data.id}')" contenteditable="true"></b></font>
                    <span id="principal_signature_box_${session}_${term}" hidden style="float: right; font-weight: bold;">Signature : <img id="principal_signature_${session}_${term}" alt="" style="width: 120px; height: 40px; object-fit: contain; object-position: left center; vertical-align: middle;" hidden><span id="principal_signature_blank_${session}_${term}" style="display: inline-block; width: 120px; height: 40px; border-bottom: 1px solid #000; vertical-align: middle;"></span></span>
                                     </td>
                                 </tr>

                                 

                             </tbody>

                         </table>
                     </div>
                 </div>
             </div>
         </div>
     </div>

     <!-- AFFECTIVE & PSYCHO MOTOR REPORT -->
     <div style="margin-top: 5px;" class="container">
         <p><b>(C) AFFECTIVE & PSYCHO MOTOR REPORT</b></p>
         <div class="row">
             <div class="col-md-6 table-responsive">
                 <table class="table table-sm">
                     <tbody>
                         <tr>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 Hand Writing
                             </td>
                             <td id="handwriting_${session}_${term}" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'handwriting')" contenteditable="true"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>
                         
                         <tr>
                             <td 
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 Games
                             </td>
                             <td id="games_${session}_${term}"  oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'games')" contenteditable="true"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>
                         
                         <tr>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 Handing Tools
                             </td>
                             <td id="handing_tools_${session}_${term}"  oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'handling_tools')" contenteditable="true"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>
                         <tr>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 Drawing and Painting
                             </td>
                             <td id="drawing_painting_${session}_${term}"  oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'drawing_painting')" contenteditable="true"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>
                        
                     </tbody>
                 </table>
             </div>
             <div class="col-md-6 table-responsive">
                 <table class="table table-sm">
                     <tbody>

                         <tr>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 Neatness
                             </td>
                             <td id="neatness_${session}_${term}" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'neatness')" contenteditable="true"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>
                         <tr>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 Politeness
                             </td>
                             <td id="politeness_${session}_${term}" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'politeness')" contenteditable="true"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>
                        
                         <tr>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 Co-operation with others
                             </td>
                             <td id="cooperation_${session}_${term}" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'cooperation')" contenteditable="true"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>
                         
                   
                         <tr>
                             <td
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 Health
                             </td>
                             <td id="health_${session}_${term}" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'health')" contenteditable="true"
                                 style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                 </td>

                         </tr>

                     </tbody>
                 </table>
             </div>

         </div>
     </div>
 </div>

 </div>

 <div class="page-break"></div>
`;
              }
            }
          }
        }
      } else {
        document.getElementById(
          "result_div"
        ).innerHTML = `<hr style="color: black; border: 1px solid black">
  <h3 style="text-align: center;">NO RESULT AVAILABLE</h3>
  <hr style="color: black; border: 1px solid black">`;
      }

      // PROCESS RESULT CONTAINERS
      processContainers();

      main_content = parent.body.innerHTML;
      parent.body.innerHTML = "";
      // parent.body.innerHTML = main_content.trim();
    })
    .catch((err) => console.log(err));

  // setTimeout(function () {
  //   removeSpinnerModal();
  // }, 10000);
}

async function processContainers() {
  // LOOP THROUGH THE CREATED TEMPLATE AND POPULATE ATTENDANCE , ACADEMIC PERFORMANCE COMMENTS AND PSYCHO MOTOR REPORTS
  result_containers = document.getElementsByClassName("result_container");
  for (let i = 0; i < result_containers.length; i++) {
    const containerName = result_containers[i].attributes[0].nodeValue;

    // ATTENDANCE
    await getAttendanceSummary(containerName);

    // COMMENTS AND PSYCHO MOTOR REPORTS
    await getCommentsAndPsycho(containerName);

    // ACADEMIC PERFORMANCE
    await getResult(containerName);
  }

  removeSpinnerModal();
}

function getResult(value) {
  // GET ACADEMIC PERFORMANCE

  session = value.split("_")[1];
  term = value.split("_")[2];

  return fetch(ip + "/api/student/result", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      user_type: "TEACHER",
      student_id: JSON.parse(localStorage["student_result"]).id,
      class_id:
        JSON.parse(localStorage["student_result"]).class != null
          ? JSON.parse(localStorage["student_result"]).class.id
          : "",
      session: session,
      term: term,
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      applyTranscriptHeaders(data.settings, session, term, studentIdSuffix);

      c = 1;
      if (data.result.length > 0) {
        data.result.forEach((result) => {
          if (result.subject) {
            // ATTACH CLASS TO THAT RESULT TERM AND SESSION
            document.getElementById(
              "class_" +
                value.split("_")[1] +
                "_" +
                value.split("_")[2] +
                "" +
                studentIdSuffix
            ).innerHTML = result.class.class_name;

            // ATTACH NO OF STUDENT , GRADE POSITION AND PERCENTAGE
            document.getElementById(
              "no_student_" +
                value.split("_")[1] +
                "_" +
                value.split("_")[2] +
                "" +
                studentIdSuffix
            ).innerHTML = data.no_student;

            document.getElementById(
              "class_position_" +
                value.split("_")[1] +
                "_" +
                value.split("_")[2] +
                "" +
                studentIdSuffix
            ).innerHTML = data.class_position;

          applyClassPositionSetting(
            data,
            value.split("_")[1] + "_" + value.split("_")[2] + studentIdSuffix
          );

            document.getElementById(
              "grade_position_" +
                value.split("_")[1] +
                "_" +
                value.split("_")[2] +
                "" +
                studentIdSuffix
            ).innerHTML = data.grade_position;

            document.getElementById(
              "percentage_" +
                value.split("_")[1] +
                "_" +
                value.split("_")[2] +
                "" +
                studentIdSuffix
            ).innerHTML = data.percentage;

            // SCORE TABLE
            document.getElementById(
              "scores_" +
                value.split("_")[1] +
                "_" +
                value.split("_")[2] +
                "" +
                studentIdSuffix
            ).innerHTML += `
          <tr>
              <td ${data.settings.sn.status} ${(document.getElementById(
              `sn_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.sn.status == "hidden"
                ? true
                : false)}  style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
                ${c}.
              </td>

              <td style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
                ${result.subject.subject_name}
              </td>

              <td ${data.settings.first_test.status} ${(document.getElementById(
              `first_test_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.first_test.status == "hidden"
                ? true
                : false)} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.first_ca}
              </td>

              <td ${
                data.settings.second_test.status
              } ${(document.getElementById(
              `second_test_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.second_test.status == "hidden"
                ? true
                : false)} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.second_ca}
              </td>

              <td ${data.settings.note_ass.status} ${(document.getElementById(
              `note_ass_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.note_ass.status == "hidden"
                ? true
                : false)} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.note_assignment}
              </td>

              <td ${data.settings.cbt.status} ${(document.getElementById(
              `cbt_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.cbt.status == "hidden"
                ? true
                : false)} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.cbt}
              </td>

                <td ${data.settings.project.status} ${(document.getElementById(
              `project_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.project.status == "hidden"
                ? true
                : false)} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.project}
              </td>

              <td ${data.settings.exam.status} ${(document.getElementById(
              `exam_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.exam.status == "hidden"
                ? true
                : false)} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.examination}
              </td>

              <td ${data.settings.total.status} ${(document.getElementById(
              `total_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.total.status == "hidden"
                ? true
                : false)} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.total}
              </td>

              ${
                term == "THIRD TERM"
                  ? `
              <td style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;" color: ${
                result.grade.includes("F")
                  ? "red"
                  : result.grade.includes("A")
                  ? "blue"
                  : "black"
              } ;">
                ${result.first_term}
              </td>
              
              <td style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;" color: ${
                result.grade.includes("F")
                  ? "red"
                  : result.grade.includes("A")
                  ? "blue"
                  : "black"
              } ;">
                ${result.second_term}
              </td>

              <td style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;" color: ${
                result.grade.includes("F")
                  ? "red"
                  : result.grade.includes("A")
                  ? "blue"
                  : "black"
              } ;">
                ${result.third_term}
              </td>
              
               <td ${data.settings.total.status} ${(document.getElementById(
                      `total_header_${session}_${term}${studentIdSuffix}`
                    ).hidden =
                      data.settings.total.status == "hidden"
                        ? true
                        : false)} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center; color: ${
                      result.grade.includes("F")
                        ? "red"
                        : result.grade.includes("A")
                        ? "blue"
                        : "black"
                    } ;">
                ${result.mean_score}
              </td>
              
              `
                  : ``
              }

              <td ${data.show_class_position === false ? "hidden" : ""} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${parseFloat(result.class_average).toFixed(0)}
              </td>

              <td ${data.show_class_position === false ? "hidden" : ""} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.class_lowest}
              </td>

              <td ${data.show_class_position === false ? "hidden" : ""} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.class_highest}
              </td>

              <td ${data.show_class_position === false ? "hidden" : ""} style="font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              <b>${result.position}</b>
              </td>

              <td ${data.settings.grade.status} ${(document.getElementById(
              `grade_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.grade.status == "hidden"
                ? true
                : false)} style="color: ${
              result.grade.includes("F")
                ? "red"
                : result.grade.includes("A")
                ? "blue"
                : "black"
            } ; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; text-align:center;">
              ${result.grade}
              </td>

              <td ${data.settings.remark.status} ${(document.getElementById(
              `remark_header_${session}_${term}${studentIdSuffix}`
            ).hidden =
              data.settings.remark.status == "hidden"
                ? true
                : false)} style="color: ${
              result.grade.includes("F")
                ? "red"
                : result.grade.includes("A")
                ? "blue"
                : "black"
            } ;  font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold; padding: 0px; text-align:center;">
              ${result.remark}
              </td>

            </tr>`;

            c = c + 1;
          }
        });
        value.split("_")[1];
      } else {
        // DELETE RESULT CONTAINER
        console.log("DELETE THIS VALUE " + value);
        document.getElementById(value).remove();
      }
    })
    .catch((err) => console.log(err));
}

function getCommentsAndPsycho(value) {
  // GET ACADEMIC PERFORMANCE
  return fetch(ip + "/api/student/comments-psycho", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      student_id: JSON.parse(localStorage["student_result"]).id,
      session: value.split("_")[1],
      term: value.split("_")[2],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      // POPULATE COMMENT
      document.getElementById(
        "teacher_comment_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = "<b><i>" + data.teacher_comment + "</b></i>";

      applyCommentSettings(
        data,
        value.split("_")[1] + "_" + value.split("_")[2] + studentIdSuffix
      );

      // POPULATE RATINGS
      document.getElementById(
        "handwriting_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.student_rating.handwriting;
      document.getElementById(
        "games_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.student_rating.games;
      document.getElementById(
        "handing_tools_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.student_rating.handling_tools;
      document.getElementById(
        "drawing_painting_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.student_rating.drawing_painting;
      document.getElementById(
        "neatness_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.student_rating.neatness;
      document.getElementById(
        "politeness_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.student_rating.politeness;
      document.getElementById(
        "cooperation_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.student_rating.cooperation;
      document.getElementById(
        "health_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.student_rating.health;

      localStorage.setItem("loadNextResult", "true");
    })
    .catch((err) => console.log(err));
}

function uploadCommentAndRating(type, value, rating_type) {
  document.getElementById("result_upload_style").innerHTML = `
    [contenteditable] {

      outline-color: #fc8c03;
    }`;

  fetch(ip + "/api/teacher/upload-comment-rating", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      student_id: JSON.parse(localStorage["student_result"]).id,
      type: type,
      value: value,
      rating_type: rating_type,
      session: localStorage["current_session"],
      term: localStorage["current_term"],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      if (data.success) {
        document.getElementById("result_upload_style").innerHTML = `
          [contenteditable] {
          
            outline-color: #105c05;
          }`;
        setTimeout(function () {
          // window.parent.location.reload();
        }, 1000);
      }
    })
    .catch((err) => console.log(err));
}

// BROADSHEET RESULT
function getBroadsheet() {
  // SCHOOL LOGO URL
  const school_logo_url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/school_logo.png";

  document.getElementById("school_logo").src = school_logo_url;
  document.getElementById("school_details").innerHTML =
    localStorage["SCHOOL_NAME"] + "<br>" + localStorage["SCHOOL_ADDRESS"];

  const params = {
    class: localStorage["broadsheet_class"],
    term: localStorage["broadsheet_term"],
    session: localStorage["broadsheet_session"],
  };

  if (!params.class || !params.term || !params.session) {
    return 0;
  }

  openSpinnerModal("Broadsheet is being generated, please wait...");

  fetch(ip + `/api/admin/broadsheet?` + new URLSearchParams(params), {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then((res) => {
      if (res.status == 401) {
        openAuthenticationModal();
        removeSpinnerModal();
        return;
      }
      return res.json();
    })
    .then((data) => {
      if (!data) return;

      // SET SUMMARY DATA
      document.getElementById("class__").textContent = data.summary.class;
      document.getElementById("session").textContent = data.summary.session;
      document.getElementById("term").textContent = data.summary.term;

      // CLEAR AND SET HEADER
      const headerElement = document.getElementById("header");
      headerElement.innerHTML = "";

      data.header.forEach((header) => {
        const th = document.createElement("th");
        th.textContent = header;
        th.style.cssText = "text-align:center;";
        if (header !== "STUDENT NAME" && header !== "REMARK") {
          th.classList.add("vertical-header");
        }
        th.style.fontSize = "14px";
        headerElement.appendChild(th);
      });

      // CLEAR AND SET ROWS
      const broadsheetElement = document.getElementById("broadsheet");
      broadsheetElement.innerHTML = "";

      for (const student of data.broadsheet) {
        const scores = student.scores;

        const hasValidScore =
          Array.isArray(scores) && scores.some((s) => String(s).trim() !== "");

        if (!hasValidScore) continue;

        const row = document.createElement("tr");

        // SN (Serial Number)
        const snCell = document.createElement("td");
        snCell.textContent = student.sn;
        snCell.style.cssText =
          "font-size:13px;font-family:Open Sans,sans-serif;font-weight:bold;padding:0;text-align:center;";
        row.appendChild(snCell);

        // Student Name
        const nameCell = document.createElement("td");
        nameCell.textContent = student.student_name;
        nameCell.style.cssText =
          "font-size:13px;font-family:Open Sans,sans-serif;font-weight:bold;padding:0;text-align:center;";
        row.appendChild(nameCell);

        // Scores for each subject
        student.scores.forEach((score) => {
          const scoreCell = document.createElement("td");
          scoreCell.textContent = score;
          scoreCell.style.cssText =
            "font-size:13px;font-family:Open Sans,sans-serif;font-weight:bold;padding:0;text-align:center;";
          row.appendChild(scoreCell);
        });

        // Total
        const totalCell = document.createElement("td");
        totalCell.textContent = student.total;
        totalCell.style.cssText =
          "font-size:13px;font-family:Open Sans,sans-serif;font-weight:bold;padding:2;text-align:center;";
        row.appendChild(totalCell);

        // Percentage
        const percentageCell = document.createElement("td");
        percentageCell.textContent = student.percentage;
        percentageCell.style.cssText =
          "font-size:13px;font-family:Open Sans,sans-serif;font-weight:bold;padding:2;text-align:center;";
        row.appendChild(percentageCell);

        // Position
        const positionCell = document.createElement("td");
        positionCell.textContent = student.position;
        positionCell.style.cssText =
          "font-size:13px;font-family:Open Sans,sans-serif;font-weight:bold;padding:0;text-align:center;";
        row.appendChild(positionCell);

        // Grade
        const gradeCell = document.createElement("td");
        gradeCell.textContent = student.grade;
        gradeCell.style.cssText = `font-size:13px;font-family:Open Sans,sans-serif;font-weight:bold;padding:0;text-align:center;color:${
          student.grade.includes("F")
            ? "red"
            : student.grade.includes("A")
            ? "blue"
            : "black"
        }`;
        row.appendChild(gradeCell);

        // Remark
        const remarkCell = document.createElement("td");
        remarkCell.textContent = student.remark;
        remarkCell.style.cssText = `font-size:13px;font-family:Open Sans,sans-serif;font-weight:bold;padding:0;text-align:center;color:${
          student.grade.includes("F")
            ? "red"
            : student.grade.includes("A")
            ? "blue"
            : "black"
        }`;
        row.appendChild(remarkCell);

        broadsheetElement.appendChild(row);
      }

      removeSpinnerModal();
    })
    .catch((err) => {
      console.error(err);
      removeSpinnerModal();
    });
}

async function getStudentResult(studentId = null, countMessage = "") {
  user_data = JSON.parse(localStorage["student_result"]);

  openSpinnerModal(
    "Result for " +
      user_data.first_name +
      " " +
      user_data.last_name +
      " " +
      countMessage
  );

  // IMAGE URL
  url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/student/" +
    user_data.student_id +
    `.png?timestamp=${timestamp}`;

  // SCHOOL LOGO URL
  school_logo_url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/school_logo.png";

  // SCHOOL_LOGO
  document.getElementById("school_logo_" + user_data.id).src = school_logo_url;

  // STUDENT_IMAGE
  document.getElementById("student_image_" + user_data.id).src = url;

  // POPULATE STUDENTS INFORMATION
  document.getElementById("full_name_" + user_data.id).innerHTML =
    "<b>" +
    user_data.last_name +
    "</b>" +
    " " +
    user_data.first_name +
    " " +
    user_data.middle_name;

  document.getElementById("student_id_" + user_data.id).innerHTML =
    user_data.student_id;
  document.getElementById("class_sector_" + user_data.id).innerHTML =
    user_data.class.class_sector;
  document.getElementById("school_details_" + user_data.id).innerHTML =
    localStorage["SCHOOL_NAME"] + "<br> " + localStorage["SCHOOL_ADDRESS"];

  // QR Generator
  var qrcode = new QRCode("verificationQR_" + user_data.id, {
    text: "STUDENT NUMBER",
    width: 128,
    height: 128,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });

  var sessions = [];
  var terms = [];
  sessions[0] = localStorage["broadsheet_session"];
  terms[0] = localStorage["broadsheet_term"];

  // CREATE RESULT TEMPLATE
  if (sessions.length > 0) {
    document.getElementById("result_div_" + user_data.id).innerHTML = ``;
    // LOOP THROUGH EACH SESSION AND TERM
    sessions.forEach((session) => {
      terms.forEach((term) => {
        // CREATE RESULT TEMPLATE
        document.getElementById("result_div_" + user_data.id).innerHTML += `
        <div id="result_${session}_${term}_${
          user_data.id
        }" name="result_${session}_${term}_${
          user_data.id
        }" class="container result_container_${
          user_data.id
        }" style="margin-bottom: 30px;">
        <div style="border:1px solid black; padding-bottom: 15px;" class="row">

            <div class="col-md-4">
                <div style="text-align: left;margin-top: 30px;margin-left: 50px;">
                    <h6 style="font-size: 15px;">CLASS: <strong id="class_${session}_${term}_${
          user_data.id
        }"></strong></h6>
                </div>
            </div>
            <div class="col-md-4">
                <div style="text-align: left;margin-top: 30px;margin-left: 50px;">
                    <h6 style="font-size: 15px;">SESSION: <strong>${session}</strong></h6>
                </div>
            </div>
            <div class="col-md-4">
                <div style="text-align: left;margin-top: 30px;margin-left: 50px;">
                    <h6 style="font-size: 15px;">TERM: <strong>${term}</strong></h6>
                </div>
            </div>

            <!-- ATTTENDANCE -->
            <div style="margin-top: 15px;" class="container">
                <p><b>(A) ATTTENDANCE</b></p>
                <div class="row">
                    <div class="col-md-12 table-responsive">
                        <table style="padding: 0%;" class="table table-sm">
                            <tbody>
                                <tr>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        No of times school
                                        opened
                                    </td>
                                    <td  id="opened_${session}_${term}_${
          user_data.id
        }" oninput="uploadCommentAndRatingDebouncer('ATTENDANCE',this.innerHTML,'m_school_opened')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>
                                <tr>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        No of times present
                                    </td>
                                    <td id="present_${session}_${term}_${
          user_data.id
        }" oninput="uploadCommentAndRatingDebouncer('ATTENDANCE',this.innerHTML,'m_present')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>

                                <tr id="next_resumption_row_${session}_${term}_${
          user_data.id
        }" hidden>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        Next resumption date
                                    </td>
                                    <td id="next_resumption_date_${session}_${term}_${
          user_data.id
        }"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                </div>
            </div>

            <!-- ACADEMIC PERFORMANCE -->
            <div style="margin-top: 15px;" class="col-md-12 col-lg-12 col-xl-12">
                <p><b>(B) ACADEMIC PERFORMANCE</b></p>
                <div style="margin-top: 0px;">
                    <div class="card">
                        <div class="card-body">
                            <!-- SCORE TABLE -->
                            <div class="table-responsive">
                                <table style="padding: 0%;" class="table table-sm">
                                    <thead>
                                 <tr>
                                     <th id="sn_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">S/NO</th>

                                     <th id="subject_header_${session}_${term}_${
          user_data.id
        }" style="font-size: 14px; text-align:center">SUBJECT</th>

                                     <th id="first_test_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">FIRST TEST</th>

                                     <th id="second_test_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">SECOND TEST</th>

                                     <th id="note_ass_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">NOTE/ASS</th>

                                     <th id="cbt_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">CBT</th>

                                     <th id="project_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">PROJECT</th>

                                     <th id="exam_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">EXAMINATION</th>

                                     <th id="total_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">TOTAL</th>

                                     ${
                                       term == "THIRD TERM"
                                         ? `
                                          <th id="first_term_header_${session}_${term}_${user_data.id}" class="vertical-header" style="font-size: 14px; color:green">FIRST TERM</th>

                                          <th id="second_term_header_${session}_${term}_${user_data.id}" class="vertical-header" style="font-size: 14px; color:green">SECOND TERM</th>

                                          <th id="third_term_header_${session}_${term}_${user_data.id}" class="vertical-header" style="font-size: 14px; color:green">THIRD TERM</th>

                                          <th id="mean_score_header_${session}_${term}_${user_data.id}" class="vertical-header" style="font-size: 14px; color:green">MEAN SCORE</th>
                                        
                                        `
                                         : ``
                                     }



                                     <th id="class_average_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">CLASS AVERAGE</th>

                                     <th id="class_lowest_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">CLASS LOWEST</th>

                                     <th id="class_highest_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">CLASS HIGHEST</th>

                                     <th id="position_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">POSITION</th>

                                     <th id="grade_header_${session}_${term}_${
          user_data.id
        }" class="vertical-header" style="font-size: 14px;">GRADE</th>

                                     <th id="remark_header_${session}_${term}_${
          user_data.id
        }" style="font-size: 14px; text-align:center">REMARK</th>
                                 </tr>
                                 
                             </thead>
                                    <tbody id="scores_${session}_${term}_${
          user_data.id
        }">

                                    
                                    
                                    </tbody>
                                </table>
                            </div>

                            <!-- POSITION AND PERCENTAGE -->
                            <div class="table-responsive">
                                <table class="table">
                                    <thead>
                                        <tr>
                                            <th style="font-size: 13px;font-style: italic;">NO IN CLASS :
                                                <span id="no_student_${session}_${term}_${
          user_data.id
        }"></span>
                                            </th>
                                            <th style="font-size: 13px;font-style: italic;">CLASS POSITION :
                                                <span id="class_position_${session}_${term}_${
          user_data.id
        }"></span>
                                            </th>
                                            <th style="font-size: 13px;font-style: italic;">GRADE POSITION :
                                                <span id="grade_position_${session}_${term}_${
          user_data.id
        }"></span>
                                            </th>
                                            <th style="font-size: 13px;font-style: italic;">PERCENTAGE :
                                                <span id="percentage_${session}_${term}_${
          user_data.id
        }"></span>
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody style="font-size: 13px;">

                                        <tr style="font-size: 13px;">
                                            <td style="font-size: 13px;font-family: Open Sans, sans-serif;"
                                                colspan="6">
                                                <span style="font-weight: bold;">Class Teacher's
                                                    Comment :
                                                </span>
                                                <font color="black"><b id="teacher_comment_${session}_${term}_${
          user_data.id
        }"></b></font>
                    <span id="teacher_signature_box_${session}_${term}_${
          user_data.id
        }" hidden style="float: right; font-weight: bold;">Signature : <img id="teacher_signature_${session}_${term}_${
          user_data.id
        }" alt="" style="width: 120px; height: 40px; object-fit: contain; object-position: left center; vertical-align: middle;" hidden><span id="teacher_signature_blank_${session}_${term}_${
          user_data.id
        }" style="display: inline-block; width: 120px; height: 40px; border-bottom: 1px solid #000; vertical-align: middle;"></span></span>
                                            </td>
                                        </tr>

                                        <tr style="font-size: 13px;">
                                            <td style="font-size: 13px;font-family: Open Sans, sans-serif;"
                                                colspan="6">
                                                <span style="font-weight: bold;">Head/Principal's
                                                    Comment :
                                                </span>
                                                <font color="black"><b id="principal_comment_${session}_${term}_${
          user_data.id
        }" oninput="uploadPrincipalCommentDebouncer(this, '${session}', '${term}', '${user_data.id}')" contenteditable="true"></b></font>
                    <span id="principal_signature_box_${session}_${term}_${
          user_data.id
        }" hidden style="float: right; font-weight: bold;">Signature : <img id="principal_signature_${session}_${term}_${
          user_data.id
        }" alt="" style="width: 120px; height: 40px; object-fit: contain; object-position: left center; vertical-align: middle;" hidden><span id="principal_signature_blank_${session}_${term}_${
          user_data.id
        }" style="display: inline-block; width: 120px; height: 40px; border-bottom: 1px solid #000; vertical-align: middle;"></span></span>
                                            </td>
                                        </tr>

                                        

                                    </tbody>

                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- AFFECTIVE & PSYCHO MOTOR REPORT -->
            <div style="margin-top: 5px;" class="container">
                <p><b>(C) AFFECTIVE & PSYCHO MOTOR REPORT</b></p>
                <div class="row">
                    <div class="col-md-6 table-responsive">
                        <table class="table table-sm">
                            <tbody>
                                <tr>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        Hand Writing
                                    </td>
                                    <td id="handwriting_${session}_${term}_${
          user_data.id
        }" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'handwriting')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>
                                
                                <tr>
                                    <td 
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        Games
                                    </td>
                                    <td id="games_${session}_${term}_${
          user_data.id
        }"  oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'games')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>
                                
                                <tr>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        Handing Tools
                                    </td>
                                    <td id="handing_tools_${session}_${term}_${
          user_data.id
        }"  oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'handling_tools')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>
                                <tr>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        Drawing and Painting
                                    </td>
                                    <td id="drawing_painting_${session}_${term}_${
          user_data.id
        }"  oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'drawing_painting')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>
                               
                            </tbody>
                        </table>
                    </div>
                    <div class="col-md-6 table-responsive">
                        <table class="table table-sm">
                            <tbody>

                                <tr>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        Neatness
                                    </td>
                                    <td id="neatness_${session}_${term}_${
          user_data.id
        }" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'neatness')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>
                                <tr>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        Politeness
                                    </td>
                                    <td id="politeness_${session}_${term}_${
          user_data.id
        }" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'politeness')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>
                               
                                <tr>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        Co-operation with others
                                    </td>
                                    <td id="cooperation_${session}_${term}_${
          user_data.id
        }" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'cooperation')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>
                                
                          
                                <tr>
                                    <td
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        Health
                                    </td>
                                    <td id="health_${session}_${term}_${
          user_data.id
        }" oninput="uploadCommentAndRatingDebouncer('RATING',this.innerHTML,'health')" contenteditable="true"
                                        style="width:60%; padding:3px; size: 5px; font-size: 13px;font-family: Open Sans, sans-serif;font-weight: bold;">
                                        </td>

                                </tr>

                            </tbody>
                        </table>
                    </div>

                </div>
            </div>
        </div>

        </div>

`;
      });
    });
  } else {
    document.getElementById(
      "result_div"
    ).innerHTML = `<hr style="color: black; border: 1px solid black">
  <h3 style="text-align: center;">NO RESULT AVAILABLE</h3>
  <hr style="color: black; border: 1px solid black">`;
  }

  // LOOP THROUGH THE CREATED TEMPLATE AND POPULATE ATTENDANCE , ACADEMIC PERFORMANCE COMMENTS AND PSYCHO MOTOR REPORTS
  result_containers = document.getElementsByClassName(
    `result_container_${user_data.id}`
  );

  for (i = 0; i < result_containers.length; i++) {
    container_name = result_containers[i].attributes[0].nodeValue;
    // ATTENDANCE
    await getAttendanceSummary(container_name);
    //ACADEMIC PERFORMANCE
    await getResult(container_name);
    // COMMENTS AND PSYCHO MOTOR REPORTS
    await getCommentsAndPsycho(container_name);

    //localStorage.setItem("loadNextResult", "true");
  }

  removeSpinnerModal();
}

async function getResultsByClass() {
  // Validate required parameters
  const params = {
    class: localStorage["broadsheet_class"],
    term: localStorage["broadsheet_term"],
    session: localStorage["broadsheet_session"],
  };

  if (!params.class || !params.term || !params.session) {
    console.error("Missing required parameters");
    return 0;
  }

  try {
    openSpinnerModal("Results are being generated, please wait...");

    // Fetch data from API
    const response = await fetch(
      ip + `/api/admin/broadsheet?` + new URLSearchParams(params),
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          school: localStorage["school"],
          "Content-type": "application/json",
          Authorization: "Bearer " + localStorage["token"],
        },
      }
    );

    if (response.status === 401) {
      openAuthenticationModal();
      removeSpinnerModal();
      return;
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data?.broadsheet?.length) {
      console.log("No results found");
      removeSpinnerModal();
      return;
    }

    // Process each student result
    const resultList = document.getElementById("result-list");
    resultList.innerHTML = ""; // Clear existing content

    let currentCount = 1;
    let studentCount = data.broadsheet.length;
    for (const student of data.broadsheet) {
      // Create result section
      // const studentSection = document.createElement('section');
      // studentSection.innerHTML = generateStudentResultHTML(student);
      // resultList.appendChild(studentSection);

      document.getElementById("result-list").innerHTML += `
        <section>
        <div style="float: right;" class="header-inline item-header">

        </div>

        <div style="border: 2px solid black;margin: 0%;" class="result-page">

            <!-- SCHOOL LOGO-->
            <div class="container">
                <div class="row">
                    <div class="col-md-4 col-lg-3">

                    </div>
                    <div class="col-md-4 col-lg-6">
                        <div class="text-center" style="margin-top: 0.5px;margin-bottom: 1px;"><img id="school_logo_${student.student_id}"
                                src="../assets/img/sample_logo.png" height="120px" width="100px"></div>

                    </div>
                    <div class="col-md-4 col-lg-3">

                    </div>
                </div>
            </div>


            <!-- RESULT HEADER -->
            <div class="container">

                <div class="row">
                    <div class="col-md-4">

                    </div>
                    <div class="col-md-4">
                        <div class="text-center" style="margin-right: 0px;margin-left: 0px;margin-top: 0px;">
                            <h5 style="font-weight: bold;font-family: Poppins, serif;">STUDENT<br>MINI-TRANSCRIPT</h5>
                        </div>
                    </div>

                    <div class="w-100" style="margin-bottom: 0px;"></div>

                    <div class="col-md-4">
                        <div id="verificationQR_${student.student_id}" style="margin-left: 100px;margin-top: 30px;" title="STUDENT NUMBER">


                        </div>
                    </div>

                    <div class="col-md-4" style="display: flex;
                    justify-content: center;">
                        <div class="text-center" style="margin-top: 5px;">
                            <p id="full_name_${student.student_id}" style="font-size: 14px;">_____________________________</p>
                            <p id="student_id_${student.student_id}" style="font-size: 14px;font-family: Quicksand, sans-serif;">
                                _____________________________</p>
                            <p id="class_sector_${student.student_id}" style="font-size: 12px;font-family: Quicksand, sans-serif;">
                                _____________________________</p>
                            <p id="school_details_${student.student_id}" style="font-size: 10px;font-family: Poppins;">
                                <b>_____________________________</b>
                            </p>
                        </div>
                    </div>
                    <div class="col-md-4" style="display: flex;
                            justify-content: center;"><br>
                        <img style="margin-bottom: 15px; margin-top: 15px;" id="student_image_${student.student_id}"
                            src="../assets/img/sample_image.png" height="150px" width="130px">
                    </div>
                </div>
            </div>



            <div id="result_div_${student.student_id}">


                <hr style="color: black; border: 1px solid black">
                <h3 style="text-align: center;">NO RESULT AVAILABLE</h3>
                <hr style="color: black; border: 1px solid black">


            </div>


        </div>


    </section>



      <div class="page-break"></div>
        `;

      // Process student result data

      localStorage.setItem("student_result", JSON.stringify(student.student));

      await delay(4000);
      studentIdSuffix = `_${student.student_id}`;
      let countMessage = ` (${currentCount} of ${studentCount})`;
      //console.log(countMessage)
      await getStudentResult(student.student_id, countMessage);
      currentCount = currentCount + 1;
    }
  } catch (error) {
    console.error("Error fetching results:", error);
    // Optionally show error to user
    // openErrorModal("Failed to load results. Please try again.");
  } finally {
    removeSpinnerModal();
  }
}

// Helper function to generate HTML template
function generateStudentResultHTML(student) {
  return `
    <section>
      <div style="float: right;" class="header-inline item-header"></div>
      <div style="border: 2px solid black; margin: 0%;" class="result-page">
        <!-- SCHOOL LOGO -->
        <div class="container">
          <div class="row">
            <div class="col-md-4 col-lg-3"></div>
            <div class="col-md-4 col-lg-6">
              <div class="text-center" style="margin-top: 2px; margin-bottom: 10px;">
                <img id="school_logo_${student.student_id}" src="../assets/img/sample_logo.png"  height="200px" width="250px">
              </div>
            </div>
            <div class="col-md-4 col-lg-3"></div>
          </div>
        </div>

        <!-- RESULT HEADER -->
        <div class="container">
          <div class="row">
            <div class="col-md-4"></div>
            <div class="col-md-4">
              <div class="text-center" style="margin: 0; margin-top: 0;">
                <h5 style="font-weight: bold; font-family: Poppins, serif;">STUDENT<br>MINI-TRANSCRIPT</h5>
              </div>
            </div>
            <div class="w-100" style="margin-bottom: 0px;"></div>
            <div class="col-md-4">
              <div id="verificationQR_${student.student_id}" style="margin-left: 100px; margin-top: 30px;" title="STUDENT NUMBER"></div>
            </div>
            <div class="col-md-4" style="display: flex; justify-content: center;">
              <div class="text-center" style="margin-top: 30px;">
                <p id="full_name_${student.student_id}" style="font-size: 14px;">_____________________________</p>
                <p id="student_id_${student.student_id}" style="font-size: 14px; font-family: Quicksand, sans-serif;">_____________________________</p>
                <p id="class_sector_${student.student_id}" style="font-size: 14px; font-family: Quicksand, sans-serif;">_____________________________</p>
                <p id="school_details_${student.student_id}" style="font-size: 14px; font-family: Poppins;">
                  <b>_____________________________</b>
                </p>
              </div>
            </div>
            <div class="col-md-4" style="display: flex; justify-content: center;">
              <br>
              <img style="margin-bottom: 15px; margin-top: 15px;" id="student_image_${student.student_id}"
                src="../assets/img/sample_image.png" height="150px" width="130px">
            </div>
          </div>
        </div>

        <div id="result_div_${student.student_id}">
          <hr style="color: black; border: 1px solid black">
          <h3 style="text-align: center;">NO RESULT AVAILABLE</h3>
          <hr style="color: black; border: 1px solid black">
        </div>
      </div>
    </section>
  `;
}

// STUDENT ATTENDANCE

function getAttendanceSummary(value) {
  // GET ACADEMIC PERFORMANCE
  return fetch(ip + "/api/student/attendance-summary", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      student_id: JSON.parse(localStorage["student_result"]).id,
      session: value.split("_")[1],
      term: value.split("_")[2],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      document.getElementById(
        "opened_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.opened;
      document.getElementById(
        "present_" +
          value.split("_")[1] +
          "_" +
          value.split("_")[2] +
          "" +
          studentIdSuffix
      ).innerHTML = data.present;
    })
    .catch((err) => console.log(err));
}

// EXPORT LIST
function exportStudentList() {
  // PUSH TO API
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/student/export-list", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.blob();
    })

    .then((blob) => {
      var url = window.URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "student-list.xlsx";
      document.body.appendChild(a); // we need to append the element to the dom -> otherwise it will not work in firefox
      a.click();
      a.remove(); //afterwards we remove the element again
    })
    .catch((err) => console.log(err));
}

//STUDENT UPLOAD IMAGE
function readURL(input) {
  if (input.files && input.files[0]) {
    var reader = new FileReader();
    reader.onload = function (e) {
      $("#imagePreview").css(
        "background-image",
        "url(" + e.target.result + ")"
      );
      $("#imagePreview").hide();
      $("#imagePreview").fadeIn(650);
    };
    reader.readAsDataURL(input.files[0]);
  }
}

$("#imageUpload").change(function () {
  readURL(this);
});

function updateStudent() {
  var first_name = document.getElementById("first_name").value;
  var middle_name = document.getElementById("middle_name").value;
  var last_name = document.getElementById("last_name").value;
  var gender = document.getElementById("gender").value;
  var dob = document.getElementById("dob").value;
  var religion = document.getElementById("religion").value;
  var joining_date = document.getElementById("joining_date").value;
  var home_address = document.getElementById("home_address").value;
  var state = document.getElementById("state").value.toUpperCase();
  var student_class = document.getElementById("classes").value;

  var guardian_name = document.getElementById("guardian_name").value;
  var guardian_phone = document.getElementById("guardian_phone").value;
  var guardian_email = document.getElementById("guardian_email").value;
  var guardian_address = document.getElementById("guardian_address").value;

  if (
    first_name != "" &&
    last_name != "" &&
    middle_name != "" &&
    gender != "" &&
    dob != "" &&
    religion != "" &&
    home_address != "" &&
    state != "" &&
    student_class != "" &&
    guardian_name != "" &&
    guardian_phone != "" &&
    guardian_address != ""
  ) {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/edit-student", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        student_id: JSON.parse(localStorage["editStudent"]).id,
        first_name: first_name,
        last_name: last_name,
        middle_name: middle_name,
        gender: gender,
        dob: dob,
        religion: religion,
        joining_date: joining_date,
        home_address: home_address,
        state: state,
        student_class: student_class,
        guardian_name: guardian_name,
        guardian_phone: guardian_phone,
        guardian_email: guardian_email,
        guardian_address: guardian_address,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            parent.getAllStudentForTable();
            parent.$("#editModal").modal("hide");
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that no field is empty.</b>");
  }
}

function updateStudentProfileStatus(id) {
  if (!confirm("You are about to change this Student's profile status?")) {
    return 0;
  }
  // PUSH TO API
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/update-student-profilestatus/" + id, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        // setTimeout(function () {
        getAllStudentForTable();
        // }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function updateTranscriptAccess(id) {
  if (!confirm("You are about to change this Student's Transcript Access ?")) {
    return 0;
  }
  // PUSH TO API
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/update-student-transcript-access/" + id, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        // setTimeout(function () {
        getAllStudentForTranscript();
        // }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function deleteStudent(id) {
  if (!confirm("You are about to delete this Student ?")) {
    return 0;
  }
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/delete-student/" + id, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        // setTimeout(function () {
        getAllStudentForTable();
        // }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function searchStudent(search_data) {
  fetch(ip + "/api/admin/search-student/" + search_data, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      console.log(data);

      var c = 1;

      if (data.length > 0) {
        document.getElementById("student_table").innerHTML = ``;
        for (i in data) {
          if (c % 2 == 0) {
            if (data[i].profile_status == "ENABLED") {
              document.getElementById("student_table").innerHTML += `
    < tr class="even" >
  
            <td>${c}.</td>
            <td>${data[i].student_id}</td>
            <td>${data[i].first_name + " " + data[i].last_name}</td>
            <td>${data[i].gender}</td>
            <td class="text-white"><span class="badge bg-success"><b>ENABLED</b></span></td>
             <td>${
               data[i].class == null ? `GRADUATED` : data[i].class.class_name
             }</td>
            <td>
            <a  onmouseover="viewStudent(${JSON.stringify(data[i])
              .replace(/'/g, "")
              .replace(
                /"/g,
                "'"
              )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                    data-bs-target="#viewModal"><i class="fas fa-eye"></i> View</a>
            <a  onmouseover="reloadEditFrame(); editStudent(${JSON.stringify(
              data[i]
            ).replace(
              /"/g,
              "'"
            )}) " class="btn btn - warning" data-bs-toggle="modal"
data - bs - target="#editModal" > <i class="fas fa-edit"></i> Edit</a >

            
            <a  onclick="updateStudentProfileStatus(${
              data[i].id
            })" class="btn gradient-orange-peel"><i
                class="fas fa-lock"></i> Disable</a>  

            <a  onclick="viewStudentIDCard(${JSON.stringify(data[i])
              .replace(/'/g, "")
              .replace(
                /"/g,
                "'"
              )}) " class="btn btn - secondary text - white"><i
class="fas fa-id-card" ></i >
  ID Card</a >

    <a onclick="deleteStudent(${
      data[i].id
    })" class="btn btn-danger text-white"><i
        class="fas fa-trash"></i>
      Delete</a>
            </td >

  <tr>`;
            } else {
              document.getElementById("student_table").innerHTML += `
            <tr class="even">
  
            <td>${c}.</td>
            <td>${data[i].student_id}</td>
            <td>${data[i].first_name + " " + data[i].last_name}</td>
            <td>${data[i].gender}</td>
            <td class="text-white"><span class="badge bg-danger"><b>DISABLED</b></span></td>
             <td>${
               data[i].class == null ? `GRADUATED` : data[i].class.class_name
             }</td>
            <td>
            <a  onmouseover="viewStudent(${JSON.stringify(data[i])
              .replace(/'/g, "")
              .replace(
                /"/g,
                "'"
              )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                    data-bs-target="#viewModal"><i class="fas fa-eye"></i> View</a>
            <a  onmouseover="reloadEditFrame(); editStudent(${JSON.stringify(
              data[i]
            ).replace(
              /"/g,
              "'"
            )})" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>

            
            <a  onclick="updateStudentProfileStatus(${
              data[i].id
            })" href="#" class="btn gradient-orange-peel"><i class="fas fa-unlock-alt"></i> Enable</a>  

            <a  onclick="viewStudentIDCard(${JSON.stringify(data[i])
              .replace(/'/g, "")
              .replace(/"/g, "'")})" class="btn btn-secondary text-white"><i
                        class="fas fa-id-card"></i>
                    ID Card</a> 
            
            <a  onclick="deleteStudent(${
              data[i].id
            })" class="btn btn-danger text-white"><i
                        class="fas fa-trash"></i>
                    Delete</a>
            </td>
  
        <tr>`;
            }
          } else {
            if (data[i].profile_status == "ENABLED") {
              document.getElementById("student_table").innerHTML += `
            <tr class="odd">
  
            <td>${c}.</td>
            <td>${data[i].student_id}</td>
            <td>${data[i].first_name + " " + data[i].last_name}</td>
            <td>${data[i].gender}</td>
            <td class="text-white"><span class="badge bg-success"><b>ENABLED</b></span></td>
             <td>${
               data[i].class == null ? `GRADUATED` : data[i].class.class_name
             }</td>
            <td>
            <a  onmouseover="viewStudent(${JSON.stringify(data[i])
              .replace(/'/g, "")
              .replace(
                /"/g,
                "'"
              )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                    data-bs-target="#viewModal"><i class="fas fa-eye"></i> View</a>
            <a  onmouseover="reloadEditFrame(); editStudent(${JSON.stringify(
              data[i]
            ).replace(
              /"/g,
              "'"
            )})" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>

            
            <a  onclick="updateStudentProfileStatus(${
              data[i].id
            })" href="#" class="btn gradient-orange-peel"><i
                class="fas fa-lock"></i> Disable</a>  

            <a  onclick="viewStudentIDCard(${JSON.stringify(data[i])
              .replace(/'/g, "")
              .replace(/"/g, "'")})" class="btn btn-secondary text-white"><i
                        class="fas fa-id-card"></i>
                    ID Card</a> 
            
            <a  onclick="deleteStudent(${
              data[i].id
            })" class="btn btn-danger text-white"><i
                        class="fas fa-trash"></i>
                    Delete</a>
            </td>
  
        <tr>`;
            } else {
              document.getElementById("student_table").innerHTML += `
            <tr class="odd">
  
            <td>${c}.</td>
            <td>${data[i].student_id}</td>
            <td>${data[i].first_name + " " + data[i].last_name}</td>
            <td>${data[i].gender}</td>
            <td class="text-white"><span class="badge bg-danger"><b>DISABLED</b></span></td>
             <td>${
               data[i].class == null ? `GRADUATED` : data[i].class.class_name
             }</td>
            <td>
            <a  onmouseover="viewStudent(${JSON.stringify(data[i])
              .replace(/'/g, "")
              .replace(
                /"/g,
                "'"
              )})"  class="btn btn-primary text-white" data-bs-toggle="modal"
                                                    data-bs-target="#viewModal"><i class="fas fa-eye"></i> View</a>
            <a  onmouseover="reloadEditFrame(); editStudent(${JSON.stringify(
              data[i]
            ).replace(
              /"/g,
              "'"
            )})" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>

            
            <a  onclick="updateStudentProfileStatus(${
              data[i].id
            })" href="#" class="btn gradient-orange-peel"><i class="fas fa-unlock-alt"></i> Enable</a>  

            <a  onclick="viewStudentIDCard(${JSON.stringify(data[i])
              .replace(/'/g, "")
              .replace(/"/g, "'")})" class="btn btn-secondary text-white"><i
                        class="fas fa-id-card"></i>
                    ID Card</a> 
            
            <a  onclick="deleteStudent(${
              data[i].id
            })" class="btn btn-danger text-white"><i
                        class="fas fa-trash"></i>
                    Delete</a>
            </td>
  
        <tr>`;
            }
          }

          c = c + 1;
        }
      } else {
        errortoast("<b>Student not found</b>");
      }
    })
    .catch((err) => console.log(err));
}

function viewStudentIDCard(data) {
  localStorage.setItem("student_id_card", JSON.stringify(data));
  window.parent.location.assign(domain + "/admin/student-id-card2.html");
}

function viewStaffIDCard(data) {
  localStorage.setItem("staff_id_card", JSON.stringify(data));
  window.parent.location.assign(domain + "/admin/staff-id-card.html");
}

function uploadImage1(image, student_id) {
  const formData = new FormData();

  formData.append("file", image);
  formData.append("id", student_id);
  formData.append("type", "STUDENT");

  // Select your input type file and store it in a variable

  // This will upload the file after having read it
  return fetch(ip + "/api/admin/upload-image", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      Authorization: "Bearer " + localStorage["token"],
    },
    body: formData,
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        toastr.remove();
        successtoast("<b>" + student_id + " was created successfully. </b>");
        setTimeout(function () {
          parent.getAllStudentForTable();
          parent.$("#modalYT").modal("hide");
        }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
  // // Event handler executed when a file is selected
  // const onSelectFile = () => upload(input.files[0]);

  // // Add a listener on your input
  // // It will be triggered when a file will be selected
  // input.addEventListener("change", onSelectFile, false);
}

// DUAL TYPE UPLOAD (MAIN)
function uploadImage(type) {
  console.log("TYPE : " + type);
  // CHECK IMAGE
  const input = document.getElementById("imageUpload");
  console.log(input.files);
  image = input.files;

  if (image.length < 1) {
    return alert("Please select image !");
  }

  warningtoast("Uploading ... Please wait");
  const formData = new FormData();

  var id = "";

  if (type == "STUDENT") {
    id = JSON.parse(localStorage["editStudent"]).student_id;
  } else {
    id = JSON.parse(localStorage["editTeacher"]).teacher_id;
  }

  formData.append("file", image[0]);
  formData.append("id", id);
  formData.append("type", type);

  // This will upload the file after having read it
  return fetch(ip + "/api/admin/upload-image", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      Authorization: "Bearer " + localStorage["token"],
    },
    body: formData,
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        toastr.remove();
        successtoast("<b>" + data.message + "</b>");
        setTimeout(function () {
          if (type == "STUDENT") {
            parent.getAllStudentForTable();
          } else {
            parent.getAllTeacherForTable();
          }
          parent.$("#modalYT").modal("hide");
        }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

// STUDENT ID CARD
async function getStudentIDCard() {
  await getSchoolDetails();
  student_id = localStorage["student_id_card"];

  // GET SCHOOL NAME
  document.getElementById("school_name").innerHTML =
    localStorage["SCHOOL_NAME"];

  // IMAGE URL
  url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/student/" +
    JSON.parse(student_id).student_id +
    `.png?timestamp=${timestamp}`;

  // STUDENT_IMAGE
  document.getElementById("user_image").src = url;

  document.getElementById("type").innerHTML = "STUDENT";

  // MINI SCHOOL LOGO
  school_logo_mini =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    `/school_logo_mini.png?timestamp=${timestamp}`;
  document.getElementById("school_logo_mini").src = school_logo_mini;

  // FILL CARD DETAILS
  document.getElementById("full_name").innerHTML =
    JSON.parse(student_id).first_name + " " + JSON.parse(student_id).last_name;

  document.getElementById("id").innerHTML = JSON.parse(student_id).student_id;

  document.getElementById("gender").innerHTML = JSON.parse(student_id).gender;

  document.getElementById("school_address").innerHTML =
    localStorage["SCHOOL_ADDRESS"];

  //StudentATDCard~id~class_id~first_name
  var qrcode = new QRCode("IDQR", {
    text:
      "StudentATDCard~" +
      JSON.parse(student_id).id +
      "~" +
      JSON.parse(student_id).class.id +
      "~" +
      JSON.parse(student_id).first_name,
    width: 128,
    height: 128,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });
}

// STAFF ID CARD
async function getStaffIDCard() {
  await getSchoolDetails();
  staff_id = localStorage["staff_id_card"];

  // GET SCHOOL NAME
  document.getElementById("school_name").innerHTML =
    localStorage["SCHOOL_NAME"];

  // IMAGE URL
  url =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    "/staff/" +
    JSON.parse(staff_id).teacher_id +
    `.png?timestamp=${timestamp}`;

  // staff_IMAGE
  document.getElementById("user_image").src = url;

  document.getElementById("type").innerHTML = "STAFF";

  // MINI SCHOOL LOGO
  school_logo_mini =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    `/school_logo_mini.png?timestamp=${timestamp}`;
  document.getElementById("school_logo_mini").src = school_logo_mini;

  // FILL CARD DETAILS
  document.getElementById("full_name").innerHTML =
    JSON.parse(staff_id).first_name + " " + JSON.parse(staff_id).last_name;

  document.getElementById("id").innerHTML = JSON.parse(staff_id).teacher_id;

  document.getElementById("gender").innerHTML = JSON.parse(staff_id).gender;

  document.getElementById("school_address").innerHTML =
    localStorage["SCHOOL_ADDRESS"];

  //TeacherATDCard~id~first_name
  var qrcode = new QRCode("IDQR", {
    text:
      "TeacherATDCard~" +
      JSON.parse(staff_id).id +
      "~" +
      JSON.parse(staff_id).first_name,
    width: 128,
    height: 128,
    colorDark: "#000000",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H,
  });
}

// CLASS

function getAllClassForTable() {
  fetch(ip + "/api/admin/all-class", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    // body: JSON.stringify({
    //   // organisation_email: email,
    //   // password: pass,
    // }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      console.log(data);
      document.getElementById("class_table").innerHTML = ``;
      var c = 1;
      for (i in data) {
        if (data[i].class_teacher != null) {
          document.getElementById("class_table").innerHTML += `
            <tr class='${c % 2 == 0 ? "even" : "odd"}'>
            <td>${c}.</td>
            <td>${data[i].class_name}</td>
            <td>${data[i].class_sector}</td>
            <td>${
              data[i].class_teacher.title +
              " " +
              data[i].class_teacher.first_name +
              " " +
              data[i].class_teacher.last_name
            }</td>
            <td>${data[i].student_no}</td>
            <td>
            <a  onmouseover="reloadEditFrame();localStorage.setItem('editClass','${
              data[i].id
            }~${data[i].class_name}~${
            data[i].class_teacher.title +
            " " +
            data[i].class_teacher.first_name +
            " " +
            data[i].class_teacher.last_name
          }~${data[i].class_teacher.id}~${
            data[i].class_sector
          }')" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
               <!-- <a  onclick="deleteClass(${
                 data[i].id
               })" class="btn btn-danger text-white"><i
                        class="fas fa-trash"></i>
                    Delete</a> -->
            </td>
  
        </tr>`;
        } else {
          document.getElementById("class_table").innerHTML += `
            <tr class='${c % 2 == 0 ? "even" : "odd"}'>
            <td>${c}.</td>
            <td>${data[i].class_name}</td>
            <td>${data[i].class_sector}</td>
            <td class="text-white"><span class="badge bg-danger"><b>TEACHER NOT ASSIGNED</b></span></td>
            <td>${data[i].student_no}</td>
            <td>
            <a  onmouseover="reloadEditFrame();localStorage.setItem('editClass','${
              data[i].id
            }~${data[i].class_name}~~~${
            data[i].class_sector
          }')" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                <!-- <a  onclick="deleteClass(${
                  data[i].id
                })" class="btn btn-danger text-white"><i
                        class="fas fa-trash"></i>
                    Delete</a> -->
            </td>
  
        </tr>`;
        }

        c = c + 1;
      }
      paginateTable();
    })
    .catch((err) => console.log(err));
}

function getAllClassForDropDown() {
  openSpinnerModal("Fetch class");
  fetch(ip + "/api/admin/all-class", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        //  window.parent.location.assign(domain +"/admin/");
      }
      return res.json();
    })

    .then((data) => {
      removeSpinnerModal();
      if (data.length > 0) {
        for (i in data) {
          document.getElementById(
            "classes"
          ).innerHTML += `<option value="${data[i].id}">${data[i].class_name}</option>`;
        }
      }
    })
    .catch((err) => console.log(err));
}

function editClass(id, class_name, class_teacher) {
  console.log("STORED...");
  localStorage.setItem(
    "editClass",
    id + "~" + class_name + "~" + class_teacher
  );
}

function editClassDetails() {
  console.log(localStorage["editClass"]);
  localStorage["editClass"].split("~");
  document.getElementById("class_name").value =
    localStorage["editClass"].split("~")[1];

  document.getElementById("class_teacher").innerHTML =
    localStorage["editClass"].split("~")[2] == ""
      ? `<option value="-">Please Select Teacher *</option>`
      : `<option value="${localStorage[" editClass"].split("~")[3]}">${
          localStorage["editClass"].split("~")[2]
        }</option>`;

  document.getElementById("class_sector").innerHTML =
    `< option value = "${localStorage["editClass"].split("~")[4]}" > ${
      localStorage["editClass"].split("~")[4]
    }</option > ` + document.getElementById("class_sector").innerHTML;
}

function createClass() {
  var class_name = document.getElementById("class_name").value;
  var class_sector = document.getElementById("class_sector").value;
  var class_teacher = document.getElementById("class_teacher").value;
  if (class_name != "" && class_sector != "") {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/create-class", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        class_name: class_name,
        class_sector: class_sector,
        class_teacher: class_teacher,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            parent.getAllClassForTable();
            parent.$("#modalYT").modal("hide");
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that no field is empty.</b>");
  }
}

function updateClass() {
  var class_name = document.getElementById("class_name").value;
  var class_sector = document.getElementById("class_sector").value;
  var class_teacher = document.getElementById("class_teacher").value;
  if (class_name != "" && class_sector != "") {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/edit-class", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        class_id: localStorage["editClass"].split("~")[0],
        class_name: class_name,
        class_sector: class_sector,
        class_teacher: class_teacher,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            parent.getAllClassForTable();
            parent.$("#editModal").modal("hide");
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that no field is empty.</b>");
  }
}

function deleteClass(class_id) {
  if (!confirm("You are about to delete this class ?")) {
    return 0;
  }
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/delete-class/" + class_id, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        setTimeout(function () {
          location.reload();
        }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function searchClass(class_name) {
  fetch(ip + "/api/admin/search-class/" + class_name, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      console.log(data);

      var c = 1;

      if (data.length > 0) {
        document.getElementById("class_table").innerHTML = ``;
        for (i in data) {
          if (c % 2 == 0) {
            if (data[i].class_teacher != null) {
              document.getElementById("class_table").innerHTML += `
  < tr class="even" >
    
              <td>${c}.</td>
              <td>${data[i].class_name}</td>
              <td>${
                data[i].class_teacher.title +
                " " +
                data[i].class_teacher.first_name +
                " " +
                data[i].class_teacher.last_name
              }</td>
              <td>${data[i].student_no}</td>
              <td>
              <a  onmouseover="reloadEditFrame();localStorage.setItem('editClass','${
                data[i].id
              }~${data[i].class_name}~${
                data[i].class_teacher.title +
                " " +
                data[i].class_teacher.first_name +
                " " +
                data[i].class_teacher.last_name
              }~${
                data[i].class_teacher.id
              }')" class="btn btn-warning" data-bs-toggle="modal"
              data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                  <a  onclick="deleteClass(${
                    data[i].id
                  })" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td >

  <tr>`;
            } else {
              document.getElementById("class_table").innerHTML += `
              <tr class="even">
    
              <td>${c}.</td>
              <td>${data[i].class_name}</td>
              <td class="text-white"><span class="badge bg-danger"><b>TEACHER NOT ASSIGNED</b></span></td>
              <td>${data[i].student_no}</td>
              <td>
              <a  onmouseover="reloadEditFrame();localStorage.setItem('editClass','${data[i].id}~${data[i].class_name}~')" class="btn btn-warning" data-bs-toggle="modal"
              data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                  <a  onclick="deleteClass(${data[i].id})" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td>
    
          <tr>`;
            }
          } else {
            if (data[i].class_teacher != null) {
              document.getElementById("class_table").innerHTML += `
              <tr class="odd">
    
              <td>${c}.</td>
              <td>${data[i].class_name}</td>
              <td>${
                data[i].class_teacher.title +
                " " +
                data[i].class_teacher.first_name +
                " " +
                data[i].class_teacher.last_name
              }</td>
              <td>${data[i].student_no}</td>
              <td>
              <a  onmouseover="reloadEditFrame();localStorage.setItem('editClass','${
                data[i].id
              }~${data[i].class_name}~${
                data[i].class_teacher.title +
                " " +
                data[i].class_teacher.first_name +
                " " +
                data[i].class_teacher.last_name
              }~${
                data[i].class_teacher.id
              }')" class="btn btn-warning" data-bs-toggle="modal"
              data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                  <a  onclick="deleteClass(${
                    data[i].id
                  })" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td>
    
          <tr>`;
            } else {
              document.getElementById("class_table").innerHTML += `
              <tr class="odd">
    
              <td>${c}.</td>
              <td>${data[i].class_name}</td>
              <td class="text-white"><span class="badge bg-danger"><b>TEACHER NOT ASSIGNED</b></span></td>
              <td>${data[i].student_no}</td>
              <td>
                  <a  onmouseover="reloadEditFrame();localStorage.setItem('editClass','${data[i].id}~${data[i].class_name}~')" class="btn btn-warning" data-bs-toggle="modal"
                      data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                  <a  onclick="deleteClass(${data[i].id})" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td>
    
          <tr>`;
            }
          }

          c = c + 1;
        }
      } else {
        errortoast("<b>Class not found</b>");
      }
    })
    .catch((err) => console.log(err));
}

// SUBJECT
function createSubject() {
  var subject_name = document.getElementById("subject_name").value;
  var class_id = document.getElementById("classes").value;
  var teacher = document.getElementById("teacher").value;
  if (subject_name != "" && class_id != "") {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/create-subject", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        class_id: class_id,
        subject_name: subject_name,
        teacher: teacher,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            parent.getAllSubjectForTable();
            parent.$("#modalYT").modal("hide");
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that compulsory field is not empty.</b>");
  }
}
function getAllSubjectForTable() {
  fetch(ip + "/api/admin/all-subject", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      console.log("DEBUG =>   RESULT: " + data);
      document.getElementById("subject_table").innerHTML = ``;
      var c = 1;
      for (i in data) {
        if (data[i].teacher != null) {
          console.log("DEBUG not null: " + data[i].teacher);
          console.log(data[i].teacher);
          document.getElementById("subject_table").innerHTML += `
            <tr class='${c % 2 == 0 ? "even" : "odd"}'>
  
            <td>${c}.</td>
            <td>${data[i].subject_name}</td>
             <td>${
               data[i].class == null ? `GRADUATED` : data[i].class.class_name
             }</td>
            <td>${
              data[i].teacher.title +
              " " +
              data[i].teacher.first_name +
              " " +
              data[i].teacher.last_name
            }</td>
            <td>${data[i].student_no}</td>

            <td>
            <a  onmouseover="reloadEditFrame();localStorage.setItem('editSubject','${
              data[i].id
            }~${data[i].subject_name}~${
            data[i].teacher.title +
            " " +
            data[i].teacher.first_name +
            " " +
            data[i].teacher.last_name
          }~${data[i].teacher.id}~${data[i].class.class_name}~${
            data[i].class.id
          }')" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i></a>

           <!-- <a  onclick="deleteSubject(${
             data[i].id
           })" class="btn btn-danger text-white"><i
                    class="fa fa-trash"></i></a> -->

            <a  onclick="exportSubjectSheet('${data[i].id}','${
            data[i].subject_name
          }','${data[i].class.class_name}'
            )" class="btn btn-primary text-white">
                <i class="fas fa-file-download"></i></a>       

            <a  onclick="uploadResultSheet(${
              data[i].id
            })" class="btn btn-success text-white">
                <i class="fas fa-file-upload"></i></a>   
                     
            </td>
  
        </tr>`;
        } else {
          console.log("DEBUG null: " + data[i].teacher);
          console.log(data[i].teacher);
          document.getElementById("subject_table").innerHTML += `
            <tr class='${c % 2 == 0 ? "even" : "odd"}'>
  
            <td>${c}.</td>
            <td>${data[i].subject_name}</td>
             <td>${
               data[i].class == null ? `GRADUATED` : data[i].class.class_name
             }</td>
            <td class="text-white"><span class="badge bg-danger"><b>TEACHER NOT ASSIGNED</b></span></td>
            <td>${data[i].student_no}</td>
            <td>
            <a  onmouseover="reloadEditFrame();localStorage.setItem('editSubject','${
              data[i].id
            }~${data[i].subject_name}~null~null~${data[i].class.class_name}~${
            data[i].class.id
          }')" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i></a>

            <a  onclick="deleteSubject(${
              data[i].id
            })" class="btn btn-danger text-white"><i
                    class="fa fa-trash"></i></a>

            <a  onclick="downloadResultSheet(${
              data[i].id
            })" class="btn btn-primary text-white">
                <i class="fas fa-file-download"></i></a>       

            <a  onclick="uploadResultSheet(${
              data[i].id
            })" class="btn btn-success text-white">
                <i class="fas fa-file-upload"></i></a>   
                     
            </td>
  
        </tr>`;
        }

        c = c + 1;
      }
      paginateTable();
    })
    .catch((err) => console.log(err));
}
function editSubject(id, subject_name, class_id, teacher) {
  console.log("STORED...");
  localStorage.setItem(
    "editSubject",
    id + "~" + subject_name + "~" + class_id + "~" + teacher
  );
}

function editSubjectDetails() {
  //  1~ENGLISH LANGUAGE~MISS Caitlyn Hoppe~3~JSS 1A~1
  // 2~MATHEMACTICS~ ~ ~JSS 1A~1
  console.log(localStorage["editSubject"]);
  localStorage["editSubject"].split("~");
  document.getElementById("subject_name").value =
    localStorage["editSubject"].split("~")[1];

  // FOR TEACHER
  document.getElementById("teacher").innerHTML =
    localStorage["editSubject"].split("~")[2] == "null"
      ? `<option value="-">Please Select Teacher *</option>`
      : `<option value="${localStorage[" editSubject"].split("~")[3]}">${
          localStorage["editSubject"].split("~")[2]
        }</option>`;

  // FOR CLASS
  document.getElementById("class").innerHTML =
    localStorage["editSubject"].split("~")[4] == ""
      ? document.getElementById("class").innerHTML
      : `< option value = "${localStorage["editSubject"].split("~")[5]}" > ${
          localStorage["editSubject"].split("~")[4]
        }</option > `;
}

function updateSubject() {
  var subject_name = document.getElementById("subject_name").value;
  var class_id = document.getElementById("classes").value;
  var teacher = document.getElementById("teacher").value;
  if (subject_name != "" && class_id != "") {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/edit-subject", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        subject_id: localStorage["editSubject"].split("~")[0],
        class_id: class_id,
        subject_name: subject_name,
        teacher: teacher,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            parent.getAllSubjectForTable();
            parent.$("#editModal").modal("hide");
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that compulsory field is not empty.</b>");
  }
}

function deleteSubject(subject_id) {
  if (!confirm("You are about to delete this subject ?")) {
    return 0;
  }
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/delete-subject/" + subject_id, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        setTimeout(function () {
          location.reload();
        }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function searchSubject(subject_name) {
  fetch(ip + "/api/admin/search-subject/" + subject_name, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      console.log(data);

      var c = 1;

      if (data.length > 0) {
        document.getElementById("subject_table").innerHTML = ``;
        for (i in data) {
          if (c % 2 == 0) {
            if (data[i].teacher != null) {
              console.log("DEBUG not null: " + data[i].teacher);
              console.log(data[i].teacher);
              document.getElementById("subject_table").innerHTML += `
  < tr class="even" >
    
              <td>${c}.</td>
              <td>${data[i].subject_name}</td>
               <td>${
                 data[i].class == null ? `GRADUATED` : data[i].class.class_name
               }</td>
              <td>${
                data[i].teacher.title +
                " " +
                data[i].teacher.first_name +
                " " +
                data[i].teacher.last_name
              }</td>
              <td>${data[i].student_no}</td>
              <td>
              <a  onmouseover="reloadEditFrame();localStorage.setItem('editSubject','${
                data[i].id
              }~${data[i].subject_name}~${
                data[i].teacher.title +
                " " +
                data[i].teacher.first_name +
                " " +
                data[i].teacher.last_name
              }~${data[i].teacher.id}~${data[i].class.class_name}~${
                data[i].class.id
              }')" class="btn btn-warning" data-bs-toggle="modal"
              data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                  <a  onclick="deleteSubject(${
                    data[i].id
                  })" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td >

  <tr>`;
            } else {
              console.log("DEBUG null: " + data[i].teacher);
              console.log(data[i].teacher);
              document.getElementById("subject_table").innerHTML += `
    <tr class="even">

      <td>${c}.</td>
      <td>${data[i].subject_name}</td>
      <td>${data[i].class == null ? `GRADUATED` : data[i].class.class_name}</td>
      <td class="text-white"><span class="badge bg-danger"><b>TEACHER NOT ASSIGNED</b></span></td>
      <td>${data[i].student_no}</td>
      <td>
        <a onmouseover="reloadEditFrame();localStorage.setItem('editSubject','${
          data[i].id
        }~${data[i].subject_name}~ ~ ~${data[i].class.class_name}~${
                data[i].class.id
              }')" class="btn btn-warning" data-bs-toggle="modal"
          data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
        <a onclick="deleteClass(${
          data[i].id
        })" class="btn btn-danger text-white"><i
            class="fas fa-trash"></i>
          Delete</a>
      </td>

      <tr>`;
            }
          } else {
            if (data[i].teacher != null) {
              document.getElementById("subject_table").innerHTML += `
              <tr class="odd">
    
              <td>${c}.</td>
              <td>${data[i].subject_name}</td>
               <td>${
                 data[i].class == null ? `GRADUATED` : data[i].class.class_name
               }</td>
              <td>${
                data[i].teacher.title +
                " " +
                data[i].teacher.first_name +
                " " +
                data[i].teacher.last_name
              }</td>
              <td>${data[i].student_no}</td>
              <td>
              <a  onmouseover="reloadEditFrame();localStorage.setItem('editSubject','${
                data[i].id
              }~${data[i].subject_name}~${
                data[i].teacher.title +
                " " +
                data[i].teacher.first_name +
                " " +
                data[i].teacher.last_name
              }~${data[i].teacher.id}~${data[i].class.class_name}~${
                data[i].class.id
              }')" class="btn btn-warning" data-bs-toggle="modal"
              data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                  <a  onclick="deleteSubject(${
                    data[i].id
                  })" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td>
    
          <tr>`;
            } else {
              document.getElementById("subject_table").innerHTML += `
              <tr class="odd">
    
              <td>${c}.</td>
              <td>${data[i].subject_name}</td>
               <td>${
                 data[i].class == null ? `GRADUATED` : data[i].class.class_name
               }</td>
              <td class="text-white"><span class="badge bg-danger"><b>TEACHER NOT ASSIGNED</b></span></td>
              <td>${data[i].student_no}</td>
              <td>
                  <a  onmouseover="reloadEditFrame();localStorage.setItem('editSubject','${
                    data[i].id
                  }~${data[i].subject_name}~ ~ ~${data[i].class.class_name}~${
                data[i].class.id
              }')" class="btn btn-warning" data-bs-toggle="modal"
                      data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                  <a  onclick="deleteSubject(${
                    data[i].id
                  })" class="btn btn-danger text-white"><i
                          class="fas fa-trash"></i>
                      Delete</a>
              </td>
    
          <tr>`;
            }
          }

          c = c + 1;
        }
      } else {
        errortoast("<b>Subject not found</b>");
      }
    })
    .catch((err) => console.log(err));
}

function exportSubjectSheet(subject_id, subject_name, class_name) {
  // PUSH TO API
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/subject/export-sheet", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      subject_id: subject_id,
      session: localStorage["current_session"],
      subject_name: subject_name,
      class_name: class_name,
      term: localStorage["current_term"],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.blob();
    })

    .then((blob) => {
      var url = window.URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download =
        subject_name +
        "_" +
        class_name +
        "_" +
        localStorage["current_session"] +
        "_" +
        localStorage["current_term"] +
        ".xlsx";
      document.body.appendChild(a); // we need to append the element to the dom -> otherwise it will not work in firefox
      a.click();
      a.remove(); //afterwards we remove the element again
    })
    .catch((err) => console.log(err));
}

function importSubjectSheet() {}

function getPreviousSubjectRegistration(student_id, class_id, session, term) {
  registered_subject = [];
  fetch(ip + "/api/student/registered-subject-id", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      student_id: student_id,
      class: class_id,
      session: session,
      term: term,
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        removeSpinnerModal();
        openAuthenticationModal();
        return 0;
      }
      return res.json();
    })

    .then((data) => {
      data.forEach((i) => {
        registered_subject.push(i);
      });

      document.getElementById("number_registered").innerHTML =
        "Total registered: " + registered_subject.length;
    })
    .catch((err) => console.log(err));

  return registered_subject;
}

function getAllSubjectForRegistration() {
  openSpinnerModal("Fetch subject to register for student");
  student_id = document.getElementById("student").value;
  class_id = document.getElementById("classes").value;
  session = document.getElementById("session_term").value.split("-")[0];
  term = document.getElementById("session_term").value.split("-")[1];

  registered_subject = [];
  registered_subject = getPreviousSubjectRegistration(
    student_id,
    class_id,
    session,
    term
  );

  var c = 0;
  // GET REGISTERED SUBJECT
  fetch(ip + "/api/student/registered-subject", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      student_id: student_id,
      class: class_id,
      session: session,
      term: term,
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        removeSpinnerModal();
        openAuthenticationModal();
        return 0;
      }
      return res.json();
    })

    .then((data) => {
      removeSpinnerModal();
      document.getElementById("subject_table").innerHTML = ``;

      // FIRST POPULATE COMPULSORY AND ELECTIVE REGISTERED FOR THE STUDENT
      for (i in data) {
        if (data[i].subject_type == "COMPULSORY") {
          document.getElementById("subject_table").innerHTML += `
            <tr>
    
                  <td><input type="checkbox" class="form-check-input ml-0" name="subject_registration"
                  value="${
                    data[i].subject_id
                  }" checked  onclick="this.checked = !this.checked">
                  </td>
    
                  <td>${c + 1}.</td>
                  <td> <small><i class="fa fa-star" aria-hidden="true"></i></small> ${
                    data[i].subject_name
                  }</td>
                  <td>${data[i].subject_type}</td>
                  <td>${data[i].teacher}</td>
                  
               
                  
        
              </tr>`;
        } else {
          document.getElementById("subject_table").innerHTML += `
            <tr>
    
                  <td><input type="checkbox" class="form-check-input ml-0" name="subject_registration_elective"
                  value="${data[i].subject_id}" checked ">
                  </td>
    
                  <td>${c + 1}.</td>
                  <td> <small><i class="fa fa-shapes" aria-hidden="true"></i></small> ${
                    data[i].subject_name
                  }</td>
                  <td>${data[i].subject_type}</td>
                  <td>${data[i].teacher}</td>
                  
               
                  
        
              </tr>`;
        }

        c = c + 1;
      }

      // NOW GET ELECTIVE SUBJECT
      fetch(ip + "/api/admin/all-subject", {
        method: "GET",
        headers: {
          Accept: "application/json",
          school: localStorage["school"],
          "Content-type": "application/json",
          Authorization: "Bearer " + localStorage["token"],
        },
      })
        .then(function (res) {
          console.log(res.status);
          if (res.status == 401) {
            openAuthenticationModal();
          }
          return res.json();
        })

        .then((data) => {
          for (i in data) {
            if (registered_subject.includes(data[i].id.toString())) {
              continue;
            }

            if (data[i].class.id != parseInt(class_id)) {
              continue;
            }
            document.getElementById("subject_table").innerHTML += `
        <tr>

          <td><input type="checkbox" class="form-check-input ml-0" name="subject_registration_elective"
            value="${data[i].id}">
          </td>

          <td>${c + 1}.</td>
          <td><i class="fa fa-shapes"></i> ${data[i].subject_name}</td>
          <td>ELECTIVE</td>
          <td>${
            data[i].teacher.title +
            " " +
            data[i].teacher.first_name +
            " " +
            data[i].teacher.last_name
          }</td>



        </tr>`;

            c = c + 1;
          }

          table = document.getElementById("subject_table");
          if (table.rows.length == 0) {
            document.getElementById("subject_table").innerHTML = `
              <tr>
                  <td colspan="12">
                      <center>No subject registered</center>
                  </td>
              </tr>
            `;
          }
        })
        .catch((err) => console.log(err));
    })
    .catch((err) => console.log(err));
}

function registerSubject() {
  student_id = document.getElementById("student").value;
  class_id = document.getElementById("classes").value;
  session = document.getElementById("session_term").value.split("-")[0];
  term = document.getElementById("session_term").value.split("-")[1];
  var subject_to_register = [];

  var selected_subject = document.getElementsByName(
    "subject_registration_elective"
  );
  for (var i = 0; i < selected_subject.length; i++) {
    if (selected_subject[i].checked == true) {
      subject_to_register.push(selected_subject[i].value);
    }
  }

  console.log(subject_to_register);
  //   subject_to_register.length >= 1
  if (true) {
    if (
      confirm(
        "Kindly confirm you would like to register the selected subject for session " +
          session +
          " " +
          term +
          " for the selected student"
      )
    ) {
      openSpinnerModal("Register subject for student");
      document.getElementById("register_subject").innerHTML = `<i
          class="fa fa-spinner fa-spin"></i> Registering ...`;

      // PUSH TO API
      fetch(ip + "/api/student/register-subject", {
        method: "POST",
        headers: {
          Accept: "application/json",
          school: localStorage["school"],
          "Content-type": "application/json",
          Authorization: "Bearer " + localStorage["token"],
        },
        body: JSON.stringify({
          student_id: student_id,
          subject_to_register: subject_to_register,
          class: class_id,
          session: session,
          term: term,
        }),
      })
        .then(function (res) {
          console.log(res.status);
          if (res.status == 401) {
            openAuthenticationModal();
          }
          return res.json();
        })

        .then((data) => {
          removeSpinnerModal();
          if (data.success) {
            alert("" + data.message + "");
            setTimeout(function () {
              //window.parent.location.reload();
              document.getElementById(
                "register_subject"
              ).innerHTML = `Register`;
              getAllSubjectForRegistration();
            }, 1000);
          } else {
            alert("" + data.message + "");
            setTimeout(function () {
              window.parent.location.reload();
            }, 1000);
          }
        })
        .catch((err) => console.log(err));
    }
  } else {
    alert("No subject selected !");
  }
}

function getAllSubjectForTable() {
  fetch(ip + "/api/admin/all-subject", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      console.log("DEBUG =>   RESULT: " + data);
      document.getElementById("subject_table").innerHTML = ``;
      var c = 1;
      for (i in data) {
        if (data[i].teacher != null) {
          console.log("DEBUG not null: " + data[i].teacher);
          console.log(data[i].teacher);
          document.getElementById("subject_table").innerHTML += `
            <tr class='${c % 2 == 0 ? "even" : "odd"}'>
  
            <td>${c}.</td>
            <td>${data[i].subject_name}</td>
             <td>${
               data[i].class == null ? `GRADUATED` : data[i].class.class_name
             }</td>
            <td>${
              data[i].teacher.title +
              " " +
              data[i].teacher.first_name +
              " " +
              data[i].teacher.last_name
            }</td>
            <td>${data[i].student_no}</td>

            <td>
            <a  onclick="reloadEditFrame();localStorage.setItem('editSubject','${
              data[i].id
            }~${data[i].subject_name}~${
            data[i].teacher.title +
            " " +
            data[i].teacher.first_name +
            " " +
            data[i].teacher.last_name
          }~${data[i].teacher.id}~${data[i].class.class_name}~${
            data[i].class.id
          }')" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i></a>

           <!-- <a  onclick="deleteSubject(${
             data[i].id
           })" class="btn btn-danger text-white"><i
                    class="fa fa-trash"></i></a> -->

            <a  onclick="exportSubjectSheet('${data[i].id}','${
            data[i].subject_name
          }','${data[i].class.class_name}'
            )" class="btn btn-primary text-white">
                <i class="fas fa-file-download"></i></a>       

            <a  onclick="uploadResultSheet(${
              data[i].id
            })" class="btn btn-success text-white">
                <i class="fas fa-file-upload"></i></a>   
                     
            </td>
  
        </tr>`;
        } else {
          console.log("DEBUG null: " + data[i].teacher);
          console.log(data[i].teacher);
          document.getElementById("subject_table").innerHTML += `
            <tr class='${c % 2 == 0 ? "even" : "odd"}'>
  
            <td>${c}.</td>
            <td>${data[i].subject_name}</td>
             <td>${
               data[i].class == null ? `GRADUATED` : data[i].class.class_name
             }</td>
            <td class="text-white"><span class="badge bg-danger"><b>TEACHER NOT ASSIGNED</b></span></td>
            <td>${data[i].student_no}</td>
            <td>
            <a  onclick="reloadEditFrame();localStorage.setItem('editSubject','${
              data[i].id
            }~${data[i].subject_name}~null~null~${data[i].class.class_name}~${
            data[i].class.id
          }')" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i></a>

            <a  onclick="deleteSubject(${
              data[i].id
            })" class="btn btn-danger text-white"><i
                    class="fa fa-trash"></i></a>

            <a  onclick="downloadResultSheet(${
              data[i].id
            })" class="btn btn-primary text-white">
                <i class="fas fa-file-download"></i></a>       

            <a  onclick="uploadResultSheet(${
              data[i].id
            })" class="btn btn-success text-white">
                <i class="fas fa-file-upload"></i></a>   
                     
            </td>
  
        </tr>`;
        }

        c = c + 1;
      }
      paginateTable();
    })
    .catch((err) => console.log(err));
}

//
function getPreviousSubjectRegistration2(class_id, session, term) {
  registered_subject = [];
  fetch(ip + "/api/teacher/registered-subject", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      both_elective_and_compulsory: false,
      class: class_id,
      session: session,
      term: term,
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      data.forEach((i) => {
        registered_subject.push(i);
      });
      document.getElementById("number_registered").innerHTML =
        "Total registered: " +
        countDistinct(registered_subject, registered_subject.length);
    })
    .catch((err) => console.log(err));

  return registered_subject;
}

function getAllSubjectForTable2() {
  openSpinnerModal("Fetch subject to register for class");
  class_id = document.getElementById("classes").value;
  session = document.getElementById("session_term").value.split("-")[0];
  term = document.getElementById("session_term").value.split("-")[1];

  registered_subject = [];
  registered_subject = getPreviousSubjectRegistration2(class_id, session, term);

  console.log(registered_subject);
  fetch(ip + "/api/admin/all-subject", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      removeSpinnerModal();
      console.log("DEBUG =>   RESULT: " + data);
      document.getElementById("subject_table").innerHTML = ``;
      var c = 0;
      var nc = 1;
      for (i in data) {
        if (data[i].class.id != class_id) {
          continue;
        }

        if (data[i].teacher != null) {
          if (registered_subject.includes(data[i].id.toString())) {
            document.getElementById("subject_table").innerHTML += `
                <tr>
  
                <td><input type="checkbox" class="form-check-input ml-0" name="subject_registration"
                value="${data[i].id}" checked>
                </td>
  
                <td>${nc}.</td>
                <td> <small><i class="fa fa-star" aria-hidden="true"></i></small> ${
                  data[i].subject_name
                }</td>
                <td>COMPULSORY</td>
                <td>${
                  data[i].teacher.title +
                  " " +
                  data[i].teacher.first_name +
                  " " +
                  data[i].teacher.last_name
                }</td>
                
      
            </tr>`;
            c = c + 1;
          } else {
            document.getElementById("subject_table").innerHTML += `
              <tr>

              <td><input type="checkbox" class="form-check-input ml-0" name="subject_registration"
              value="${data[i].id}">
              </td>
              <td>${nc}.</td>
              <td>${data[i].subject_name}</td>
              <td>COMPULSORY</td>
              <td>${
                data[i].teacher.title +
                " " +
                data[i].teacher.first_name +
                " " +
                data[i].teacher.last_name
              }</td>
              
    
          </tr>`;
          }
        } else {
          if (registered_subject.includes(data[i].id.toString())) {
            document.getElementById("subject_table").innerHTML += `
              <tr>

              <td><input type="checkbox" class="form-check-input ml-0" name="subject_registration"
                value="${data[i].id}" checked>
              </td>
              <td>${nc}.</td>
              <td><small><i class="fa fa-star" aria-hidden="true"></i> ${data[i].subject_name}</td>
              <td>COMPULSORY</td>
              <td class="text-white"><span class="badge bg-danger"><b>TEACHER NOT ASSIGNED</b></span></td>
    
          </tr>`;
            c = c + 1;
          } else {
            document.getElementById("subject_table").innerHTML += `
              <tr>
    
              <td><input type="checkbox" class="form-check-input ml-0" name="subject_registration"
              value="${data[i].id}">
              </td>
              <td>${nc}.</td>
              <td>${data[i].subject_name}</td>
              <td>COMPULSORY</td>
              <td class="text-white"><span class="badge bg-danger"><b>TEACHER NOT ASSIGNED</b></span></td>
    
          </tr>`;
          }
        }

        nc = nc + 1;
      }
      document.getElementById("number_registered").innerHTML =
        "Total registered: " + c;
    })
    .catch((err) => console.log(err));
}

function registerSubject2() {
  class_id = document.getElementById("classes").value;
  session = document.getElementById("session_term").value.split("-")[0];
  term = document.getElementById("session_term").value.split("-")[1];
  var subject_to_register = [];

  var selected_subject = document.getElementsByName("subject_registration");
  for (var i = 0; i < selected_subject.length; i++) {
    if (selected_subject[i].checked == true) {
      subject_to_register.push(selected_subject[i].value);
    }
  }

  console.log(subject_to_register);
  //   subject_to_register.length >= 1
  if (true) {
    if (
      confirm(
        "Kindly confirm you would like to register the selected subject for session " +
          session +
          " " +
          term +
          " for all student in the selected class"
      )
    ) {
      openSpinnerModal("Register subject for class");
      document.getElementById("register_subject").innerHTML = `<i
          class="fa fa-spinner fa-spin"></i> Registering ...`;

      // PUSH TO API
      fetch(ip + "/api/teacher/register-subject", {
        method: "POST",
        headers: {
          Accept: "application/json",
          school: localStorage["school"],
          "Content-type": "application/json",
          Authorization: "Bearer " + localStorage["token"],
        },
        body: JSON.stringify({
          subject_to_register: subject_to_register,
          class: class_id,
          session: session,
          term: term,
        }),
      })
        .then(function (res) {
          console.log(res.status);
          if (res.status == 401) {
            openAuthenticationModal();
          }
          return res.json();
        })

        .then((data) => {
          removeSpinnerModal();
          if (data.success) {
            alert("" + data.message + "");
            setTimeout(function () {
              getAllSubjectForTable2();
              document.getElementById(
                "register_subject"
              ).innerHTML = `Register`;
            }, 1000);
          } else {
            alert("" + data.message + "");
          }
        })
        .catch((err) => console.log(err));
    }
  } else {
    alert("No subject selected !");
  }
}

// SESSION
function createSession() {
  var session = document.getElementById("session").value;
  var term = document.getElementById("term").value;
  var next_resumption_date = document.getElementById("next_resumption_date").value;

  if (session != "" && term != "") {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/create-session", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        session: session,
        term: term,
        next_resumption_date: next_resumption_date,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            window.parent.location.reload();
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that compulsory field is not empty.</b>");
  }
}

function getAllSessionForTable() {
  fetch(ip + "/api/admin/all-session", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      console.log("DEBUG =>   RESULT: " + data);
      document.getElementById("session_table").innerHTML = ``;
      var c = 1;
      for (i in data) {
        if (c % 2 == 0) {
          if (data[i].session_status == "PAST") {
            console.log("DEBUG not null: " + data[i].teacher);
            console.log(data[i].teacher);
            document.getElementById("session_table").innerHTML += `
              <tr class="even">
    
              <td>${c}.</td>
              <td>${data[i].session}</td>
              <td>${data[i].term}</td>
              <td>${formatResumptionDate(data[i].next_resumption_date) || "-"}</td>
              <td class="text-white"><span class="badge bg-danger"><b>PAST</b></span></td>
              <td>
              
                  
              </td>
    
          <tr>`;
          } else {
            console.log("DEBUG null: " + data[i].teacher);
            console.log(data[i].teacher);
            document.getElementById("session_table").innerHTML += `
            <tr class="even">
  
            <td>${c}.</td>
            <td>${data[i].session}</td>
            <td>${data[i].term}</td>
              <td>${formatResumptionDate(data[i].next_resumption_date) || "-"}</td>
            <td class="text-white"><span class="badge bg-success"><b>CURRENT</b></span></td>
            <td>
            <a  onmouseover="reloadEditFrame();localStorage.setItem('editSession','${data[i].id}~${data[i].session}~${data[i].term}~${data[i].next_resumption_date || ""}')" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                
            </td>
    
          <tr>`;
          }
        } else {
          if (data[i].session_status == "PAST") {
            document.getElementById("session_table").innerHTML += `
              <tr class="odd">
    
              <td>${c}.</td>
              <td>${data[i].session}</td>
              <td>${data[i].term}</td>
              <td>${formatResumptionDate(data[i].next_resumption_date) || "-"}</td>
              <td class="text-white"><span class="badge bg-danger"><b>PAST</b></span></td>
              <td>
             
                  
              </td>
    
          <tr>`;
          } else {
            document.getElementById("session_table").innerHTML += `
            <tr class="odd">
  
            <td>${c}.</td>
            <td>${data[i].session}</td>
            <td>${data[i].term}</td>
              <td>${formatResumptionDate(data[i].next_resumption_date) || "-"}</td>
            <td class="text-white"><span class="badge bg-success"><b>CURRENT</b></span></td>
            <td>
            <a  onmouseover="reloadEditFrame();localStorage.setItem('editSession','${data[i].id}~${data[i].session}~${data[i].term}~${data[i].next_resumption_date || ""}')" class="btn btn-warning" data-bs-toggle="modal"
            data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
                
            </td>
    
          <tr>`;
          }
        }

        c = c + 1;
      }
    })
    .catch((err) => console.log(err));
}

function editSession(id, session, term) {
  console.log("STORED...");
  localStorage.setItem("editSession", id + "~" + session + "~" + term);
}

function editSessionDetails() {
  //

  document.getElementById("session").value =
    localStorage["editSession"].split("~")[1];

  document.getElementById("term").innerHTML =
    localStorage["editSession"].split("~")[2] == ""
      ? document.getElementById("term").innerHTML
      : `<option value="${localStorage["editSession"].split("~")[2]}">${
          localStorage["editSession"].split("~")[2]
        }</option>` + document.getElementById("term").innerHTML;

  document.getElementById("next_resumption_date").value =
    localStorage["editSession"].split("~")[3] || "";
}

function updateSession() {
  var session = document.getElementById("session").value;
  var term = document.getElementById("term").value;
  var next_resumption_date = document.getElementById("next_resumption_date").value;

  if (session != "" && term != "") {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/edit-session", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        session_id: localStorage["editSession"].split("~")[0],
        session: session,
        term: term,
        next_resumption_date: next_resumption_date,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            window.parent.location.reload();
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that compulsory field is not empty.</b>");
  }
}

// GRADE SETTINGS
function createGrade() {
  var grade = document.getElementById("grade").value;
  var min = document.getElementById("min").value;
  var max = document.getElementById("max").value;
  var remark = document.getElementById("remark").value;

  if (grade != "" && min != "" && max != "" && remark != "") {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/create-grade", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        grade: grade,
        min: min,
        max: max,
        remark: remark,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            parent.getAllGradeForTable();
            parent.$("#modalYT").modal("hide");
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that compulsory field is not empty.</b>");
  }
}

function getAllGradeForTable() {
  fetch(ip + "/api/admin/all-grade", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      document.getElementById("grade_table").innerHTML = ``;
      var c = 1;
      if (data.length > 0) {
        for (i in data) {
          document.getElementById("grade_table").innerHTML += `
                <tr ${c % 2 == 0 ? 'class="even"' : 'class="odd"'}>
      
                <td>${c}.</td>
                <td>${data[i].min + " - " + data[i].max}</td>
                <td>${data[i].grade}</td>
                <td>${data[i].remark}</td>
                <td>
                    <a  onmouseover="reloadEditFrame();localStorage.setItem('editGrade','${
                      data[i].id
                    }~${data[i].min}~${data[i].max}~${data[i].grade}~${
            data[i].remark
          }')" class="btn btn-warning" data-bs-toggle="modal"
                    data-bs-target="#editModal"><i class="fas fa-edit"></i> Edit</a>
  
                    <a  onclick="deleteGrade(${
                      data[i].id
                    })" href="#" class="btn btn-danger"><i
                    class="fas fa-trash"></i>
                     Delete</a>
                 </td>
      
            <tr>`;

          c = c + 1;
        }
      } else {
        document.getElementById("grade_table").innerHTML = `NO DATA FOUND`;
      }
      //kkkkpaginateTable();
    })
    .catch((err) => console.log(err));
}

function editGradeDetails() {
  document.getElementById("grade").value =
    localStorage["editGrade"].split("~")[3];

  document.getElementById("min").value =
    localStorage["editGrade"].split("~")[1];

  document.getElementById("max").value =
    localStorage["editGrade"].split("~")[2];

  document.getElementById("remark").value =
    localStorage["editGrade"].split("~")[4];
}

function updateGrade() {
  var grade = document.getElementById("grade").value;
  var min = document.getElementById("min").value;
  var max = document.getElementById("max").value;
  var remark = document.getElementById("remark").value;

  if (grade != "" && min != "" && max != "" && remark != "") {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/edit-grade", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        grade_id: localStorage["editGrade"][0],
        grade: grade,
        min: min,
        max: max,
        remark: remark,
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          setTimeout(function () {
            parent.getAllGradeForTable();
            parent.$("#editModal").modal("hide");
          }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that compulsory field is not empty.</b>");
  }
}

function deleteGrade(id) {
  if (!confirm("You are about to delete this grade ?")) {
    return 0;
  }
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/delete-grade/" + id, {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        getAllGradeForTable();
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

// ATTENDANCE STUDENT
function getAttendanceDate() {
  document.getElementById("date").innerHTML += Date("DD-MM-YYYY").toUpperCase();
}

function takeAttendance() {
  // document.getElementById("attendance_class").innerHTML += JSON.parse(
  //   localStorage["user_data"]
  // ).data.assigned_class.class_name;

  var check_out = false;

  let scanner = new Instascan.Scanner({
    video: document.getElementById("preview"),
  });
  Instascan.Camera.getCameras()
    .then(function (cameras) {
      if (cameras.length > 0) {
        // CHECK IF BACK CAMERA IS AVAILABLE
        if (cameras.length > 1) {
          scanner.start(cameras[1]);
        } else {
          scanner.start(cameras[0]);
        }
      } else {
        alert("No cameras found");
      }
    })
    .catch(function (e) {
      console.error(e);
    });

  scanner.addListener("scan", function (qr_data) {
    // document.getElementById("student_id").value = qr_data; //StudentATDCard~id~class_id~first_name

    // NOTIFIER WHEN CARD HAS BEEN SCANNED
    //say("Card Scanned , Please wait ...");
    //alert("CARD SCANNED 👍. CLICK OK AND WAIT FOR A RESPONSE.");

    // CHECK IF CARD IS VALID
    if (qr_data.split("~")[0] != "StudentATDCard") {
      errorSound.play();
      setTimeout(function () {
        say("Invalid Card!");
      }, 1000);

      return 0;
    }

    // CHECK IF STUDENT IS ON ATTENDANCE LIST
    takenAttendance = isStudentIDInAttendanceList(qr_data.split("~")[1], "");
    console.log(takenAttendance);

    if (takenAttendance) {
      // CHECK IF STUDENT ALREADY CHECKED OUT
      checkedOut = hasStudentCheckedOut(qr_data.split("~")[1], "");
      if (checkedOut) {
        errorSound.play();
        alert("This student has been checked out.");
        return 0;
      }

      warningSound.play();
      if (window.parent.confirm("You are about to CHECK OUT this student !")) {
        // PROCEED TO CHECK OUT STUDENT
        check_out = true;
        warningSound.pause();
      } else {
        warningSound.pause();
        return 0;
      }
    }

    scanner.stop();
    openSpinnerModal("Card scanned");

    // PASS ATTENDANCE DETAILS TO API
    fetch(ip + "/api/teacher/take-attendance", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        student_id: qr_data.split("~")[1],
        class_id: qr_data.split("~")[2],
        date: getDate().split("~")[1],
        time: getDate().split("~")[0],
        check_out: check_out,
        session: localStorage["current_session"],
        term: localStorage["current_term"],
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        if (data.success) {
          successSound.play();
          setTimeout(function () {
            say(data.message);
          }, 1000);
          getAttendance();
          removeSpinnerModal();
          takeAttendance();
        } else {
          errorSound.play();
          setTimeout(function () {
            say(data.message);
          }, 1000);
          getAttendance();
        }
      })
      .catch((err) => console.log(err));
  });
}

function takeAttendanceByStudentID() {
  var check_out = false;
  var student_id = document.getElementById("student_id").value;
  if (student_id == "") {
    return alert("INPUT STUDENT ID");
  }

  // CHECK IF STUDENT IS ON ATTENDANCE LIST
  takenAttendance = isStudentIDInAttendanceList(student_id, "STUDENT_NUMBER");
  console.log(takenAttendance);

  if (takenAttendance) {
    // CHECK IF STUDENT ALREADY CHECKED OUT
    checkedOut = hasStudentCheckedOut(student_id, "STUDENT_NUMBER");
    if (checkedOut) {
      errorSound.play();
      alert("This student has been checked out.");
      return 0;
    }

    if (window.parent.confirm("You are about to CHECK OUT this student !")) {
      // PROCEED TO CHECK OUT STUDENT
      check_out = true;
    } else {
      return 0;
    }
  }

  warningtoast("Taking Attendance Please wait ...");

  // PASS ATTENDANCE DETAILS TO API
  fetch(ip + "/api/teacher/take-attendance", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      student_id: document.getElementById("student_id").value,
      class_id: "",
      date: getDate().split("~")[1],
      time: getDate().split("~")[0],
      check_out: check_out,
      session: localStorage["current_session"],
      term: localStorage["current_term"],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successSound.play();
        setTimeout(function () {
          say(data.message);
        }, 1000);
        getAttendance();
      } else {
        errorSound.play();
        setTimeout(function () {
          say(data.message);
        }, 1000);
        getAttendance();
      }
    })
    .catch((err) => console.log(err));
}

function isStudentIDInAttendanceList(student_id, check_type) {
  attendance_list = JSON.parse(localStorage["attendanceListStudent"]);
  response = false;

  if (check_type == "STUDENT_NUMBER") {
    attendance_list.forEach((attendance) => {
      takenAttendance =
        attendance.student.student_id.toString().trim() ===
        student_id.toString().trim();
      if (takenAttendance) {
        response = true;
      }
    });
  } else {
    attendance_list.forEach((attendance) => {
      takenAttendance =
        attendance.student_id.toString().trim() ===
        student_id.toString().trim();
      if (takenAttendance) {
        response = true;
      }
    });
  }

  return response;
}

function hasStudentCheckedOut(student_id, check_type) {
  attendance_list = JSON.parse(localStorage["attendanceListStudent"]);
  response = false;

  if (check_type == "STUDENT_NUMBER") {
    attendance_list.forEach((attendance) => {
      if (
        attendance.student.student_id.toString().trim() ===
        student_id.toString().trim()
      ) {
        // CHECK IF TIME-OUT IS (-)
        attendance.time_out == "-" ? (response = false) : (response = true);
      }
    });
  } else {
    attendance_list.forEach((attendance) => {
      if (
        attendance.student_id.toString().trim() === student_id.toString().trim()
      ) {
        // CHECK IF TIME-OUT IS (-)
        attendance.time_out == "-" ? (response = false) : (response = true);
      }
    });
  }

  return response;
}

function getAttendance() {
  console.log(document.getElementById("attendance_date").value);
  fetch(ip + "/api/teacher/get-attendance", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      date:
        document.getElementById("attendance_date").value != ""
          ? document.getElementById("attendance_date").value
          : getDate().split("~")[1],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      // SAVE IN THE LOCAL STORAGE FOR A LATER CHECK
      localStorage.setItem("attendanceListStudent", JSON.stringify(data));

      c = 1;
      document.getElementById("student_attendance").innerHTML = ``;
      if (data.length != 0) {
        for (i in data) {
          document.getElementById("student_attendance").innerHTML += `
              <tr ${c % 2 == 0 ? `class="even"` : `class="odd"`}>
      
                    <td>${c}.</td>
                    <td>${
                      data[i].student.first_name +
                      " " +
                      data[i].student.last_name
                    }</td>
                     <td>${
                       data[i].class == null
                         ? `GRADUATED`
                         : data[i].class.class_name
                     }</td>
                    <td>${data[i].student.gender}</td>
                    <td>${data[i].date}</td>
                    <td>${data[i].time_in}</td>
                    <td>${data[i].time_out}</td>
                    <td><span class="badge bg-success"><b>PRESENT</b></span></td>
                    
                  
          
                <tr>`;

          c = c + 1;
        }
      } else {
        document.getElementById(
          "student_attendance"
        ).innerHTML = `NO ATTENDANCE`;
      }
    })
    .catch((err) => console.log(err));
}

// TEACHER ATTENDANCE
function takeTeacherAttendance() {
  var check_out = false;

  let scanner = new Instascan.Scanner({
    video: document.getElementById("preview"),
  });
  Instascan.Camera.getCameras()
    .then(function (cameras) {
      if (cameras.length > 0) {
        // CHECK IF BACK CAMERA IS AVAILABLE
        if (cameras.length > 1) {
          scanner.start(cameras[1]);
        } else {
          scanner.start(cameras[0]);
        }
      } else {
        alert("No cameras found");
      }
    })
    .catch(function (e) {
      console.error(e);
    });

  scanner.addListener("scan", function (qr_data) {
    // document.getElementById("student_id").value = qr_data; //TeacherATDCard~id~class_id~first_name

    // NOTIFIER WHEN CARD HAS BEEN SCANNED
    // say("Card Scanned , Click OK.");
    // alert("CARD SCANNED 👍. CLICK OK AND WAIT FOR A RESPONSE.");

    // CHECK IF CARD IS VALID
    if (qr_data.split("~")[0] != "TeacherATDCard") {
      errorSound.play();
      setTimeout(function () {
        say("Invalid Card!");
      }, 1000);

      return 0;
    }

    // CHECK IF STAFF IS ON ATTENDANCE LIST
    takenAttendance = isStaffIDInAttendanceList(qr_data.split("~")[1], "");
    console.log(takenAttendance);

    if (takenAttendance) {
      // CHECK IF STAFF ALREADY CHECKED OUT
      checkedOut = hasStaffCheckedOut(qr_data.split("~")[1], "");
      if (checkedOut) {
        errorSound.play();
        alert("This staff has been checked out.");
        return 0;
      }

      warningSound.play();
      if (window.parent.confirm("You are about to CHECK OUT this staff !")) {
        // PROCEED TO CHECK OUT STAFF
        check_out = true;
        warningSound.pause();
      } else {
        warningSound.pause();
        return 0;
      }
    }

    scanner.stop();
    openSpinnerModal("Card scanned");

    // PASS ATTENDANCE DETAILS TO API
    fetch(ip + "/api/admin/take-teacher-attendance", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        staff_id: qr_data.split("~")[1],
        class_id: "00",
        date: getDate().split("~")[1],
        time: getDate().split("~")[0],
        check_out: check_out,
        session: localStorage["current_session"],
        term: localStorage["current_term"],
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        if (data.success) {
          successSound.play();
          setTimeout(function () {
            say(data.message);
          }, 1000);
          getTeacherAttendance();
          removeSpinnerModal();
          takeTeacherAttendance();
        } else {
          errorSound.play();
          setTimeout(function () {
            say(data.message);
          }, 1000);
          getTeacherAttendance();
        }
      })
      .catch((err) => console.log(err));
  });
}

function takeAttendanceByStaffID() {
  var check_out = false;
  var staff_id = document.getElementById("staff_id").value;
  if (staff_id == "") {
    return alert("INPUT STAFF ID");
  }

  // CHECK IF STAFF IS ON ATTENDANCE LIST
  takenAttendance = isStaffIDInAttendanceList(staff_id, "STAFF_NUMBER");
  console.log(takenAttendance);

  if (takenAttendance) {
    // CHECK IF Staff ALREADY CHECKED OUT
    checkedOut = hasStaffCheckedOut(staff_id, "STAFF_NUMBER");
    if (checkedOut) {
      errorSound.play();
      alert("This staff has been checked out.");
      return 0;
    }

    if (window.parent.confirm("You are about to CHECK OUT this staff !")) {
      // PROCEED TO CHECK OUT STAFF
      check_out = true;
    } else {
      return 0;
    }
  }

  warningtoast("Taking Attendance Please wait ...");

  // PASS ATTENDANCE DETAILS TO API
  fetch(ip + "/api/admin/take-teacher-attendance", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      staff_id: document.getElementById("staff_id").value,
      class_id: "",
      date: getDate().split("~")[1],
      time: getDate().split("~")[0],
      check_out: check_out,
      session: localStorage["current_session"],
      term: localStorage["current_term"],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successSound.play();
        setTimeout(function () {
          say(data.message);
        }, 1000);
        getTeacherAttendance();
      } else {
        errorSound.play();
        setTimeout(function () {
          say(data.message);
        }, 1000);
        getTeacherAttendance();
      }
    })
    .catch((err) => console.log(err));
}

function isStaffIDInAttendanceList(staff_id, check_type) {
  attendance_list = JSON.parse(localStorage["attendanceListStaff"]);
  response = false;

  if (check_type == "STAFF_NUMBER") {
    attendance_list.forEach((attendance) => {
      takenAttendance =
        attendance.teacher.teacher_id.toString().trim() ===
        staff_id.toString().trim();
      if (takenAttendance) {
        response = true;
      }
    });
  } else {
    attendance_list.forEach((attendance) => {
      takenAttendance =
        attendance.teacher_id.toString().trim() === staff_id.toString().trim();
      if (takenAttendance) {
        response = true;
      }
    });
  }

  return response;
}

function hasStaffCheckedOut(staff_id, check_type) {
  attendance_list = JSON.parse(localStorage["attendanceListStaff"]);
  response = false;

  if (check_type == "STAFF_NUMBER") {
    attendance_list.forEach((attendance) => {
      if (
        attendance.teacher.teacher_id.toString().trim() ===
        staff_id.toString().trim()
      ) {
        // CHECK IF TIME-OUT IS (-)
        attendance.time_out == "-" ? (response = false) : (response = true);
      }
    });
  } else {
    attendance_list.forEach((attendance) => {
      if (
        attendance.teacher_id.toString().trim() === staff_id.toString().trim()
      ) {
        // CHECK IF TIME-OUT IS (-)
        attendance.time_out == "-" ? (response = false) : (response = true);
      }
    });
  }

  return response;
}

function getTeacherAttendance() {
  console.log(document.getElementById("attendance_date").value);
  fetch(ip + "/api/admin/get-teacher-attendance", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      date:
        document.getElementById("attendance_date").value != ""
          ? document.getElementById("attendance_date").value
          : getDate().split("~")[1],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      // SAVE IN THE LOCAL STORAGE FOR A LATER CHECK
      localStorage.setItem("attendanceListStaff", JSON.stringify(data));

      c = 1;
      document.getElementById("teacher_attendance").innerHTML = ``;
      if (data.length != 0) {
        for (i in data) {
          document.getElementById("teacher_attendance").innerHTML += `
              <tr ${c % 2 == 0 ? `class="even"` : `class="odd"`}>
      
                    <td>${c}.</td>
                    <td>${
                      data[i].teacher.first_name +
                      " " +
                      data[i].teacher.last_name
                    }</td>
                    <td>${data[i].teacher.gender}</td>
                    <td>${data[i].date}</td>
                    <td>${data[i].time_in}</td>
                    <td>${data[i].time_out}</td>
                    <td><span class="badge bg-success"><b>PRESENT</b></span></td>
                    
                  
          
                <tr>`;

          c = c + 1;
        }
      } else {
        document.getElementById(
          "teacher_attendance"
        ).innerHTML = `NO ATTENDANCE`;
      }
    })
    .catch((err) => console.log(err));
}

function getDashboardInfo() {
  fetch(ip + "/api/admin/dashboard-information", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      document.getElementById("student_no").innerHTML = `<span class="counter"
      data-num="${data.student_no}">${data.student_no}</span>`;

      document.getElementById("teacher_no").innerHTML = `<span class="counter"
      data-num="${data.teacher_no}">${data.teacher_no}</span>`;

      document.getElementById("no_inventory_item").innerHTML = data.inventory;
    })
    .catch((err) => console.log(err));
}

// CONTROL PANEL
function saveControl() {
  warningtoast("Saving please wait ...");
  fetch(ip + "/api/admin/control-panel", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      access_result: document.getElementById("access_result").checked
        ? "YES"
        : "NO",
      register_subject: document.getElementById("register_subject").checked
        ? "YES"
        : "NO",
      update_debitor_list: document.getElementById("update_debitor_list")
        .checked
        ? "YES"
        : "NO",
      check_debitors: document.getElementById("check_debitor").checked
        ? document.getElementById("check_debitor_percentage").value + "-YES"
        : document.getElementById("check_debitor_percentage").value + "-NO",
      max_resumption: document.getElementById("max_resumption").checked
        ? document.getElementById("resumption_time").value + "-YES"
        : document.getElementById("resumption_time").value + "-NO",
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        getControl();
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function getControl() {
  fetch(ip + "/api/admin/control-panel", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      data.access_result == "YES"
        ? (document.getElementById("access_result").checked = true)
        : "";

      data.register_subject == "YES"
        ? (document.getElementById("register_subject").checked = true)
        : "";

      data.check_debitors.split("-")[1] == "YES"
        ? (document.getElementById("check_debitor").checked = true)
        : "";

      document.getElementById("check_debitor_percentage").value =
        data.check_debitors.split("-")[0];

      data.max_resumption_time.split("-")[1] == "YES"
        ? (document.getElementById("max_resumption").checked = true)
        : "";

      document.getElementById("resumption_time").value =
        data.max_resumption_time.split("-")[0];

      data.debitor_list_last_update.split("-")[1] == "YES"
        ? (document.getElementById("update_debitor_list").checked = true)
        : "";
    })
    .catch((err) => console.log(err));
}

// LESSON PLAN
function getLessonPlan(lesson_status) {
  openSpinnerModal("Lesson Plan");
  fetch(ip + "/api/teacher/lesson-plan", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      user_type: "ADMIN",
      status: lesson_status,
      subject_id: document.getElementById("subject_class").value,
      term: localStorage["current_term"],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      removeSpinnerModal();
      document.getElementById("lesson_plan_table").innerHTML = "";
      c = 1;
      data.forEach((lesson) => {
        document.getElementById("lesson_plan_table").innerHTML += `
      <tr>
        <td>${c}.</td>
        <td>${lesson.week}</td>
        <td>${lesson.teacher}</td>
        <td>${lesson.term}</td>
        <td><span class="badge ${
          lesson.status == "APPROVED"
            ? `bg-success`
            : lesson.status == "DISAPPROVED"
            ? `bg-danger`
            : `bg-warning`
        }"><b>${lesson.status}</b></span></td>
        <td>

            <a  onmouseover="populateLessonDetails(${JSON.stringify(
              lesson
            ).replace(
              /"/g,
              "'"
            )})" href="#" class="btn btn-primary" data-bs-toggle="modal"
                data-bs-target="#staticBackdrop"><i class="fas fa-eye"></i> View</a>
            <a  onclick="saveLessonPlan(${
              lesson.id
            },'APPROVE')" href="#" class="btn btn-success" data-bs-toggle="modal"
                data-bs-target="#"><i class="fas fa-edit"></i> Approve</a>
            <a  onclick="saveLessonPlan(${
              lesson.id
            },'DISAPPROVE')" href="#" class="btn btn-danger"><i class="fas fa-ban"></i>
                Disapprove</a>
        </td>
      </tr>
        `;

        c = c + 1;
      });
      paginateTable();
    })
    .catch((err) => console.log(err));
}

function populateLessonDetails(lesson) {
  document.getElementById("lp_subject_class").innerHTML =
    localStorage["lp_subject_class"];
  document.getElementById("lp_status").innerHTML = `<span class="badge ${
    lesson.status == " APPROVED"
      ? `bg-success`
      : lesson.status == "DISAPPROVED"
      ? `bg-danger`
      : `bg-warning`
  }"><b>${lesson.status}</b></span>`;

  document.getElementById("lp_teacher").innerHTML = lesson.teacher;

  document.getElementById("week1").innerHTML =
    ` <option value="${lesson.week}">${lesson.week}</option>` +
    document.getElementById("week1").innerHTML;

  document.getElementById("instructional_material").innerHTML =
    lesson.instructional_material;
  document.getElementById("previous_knowledge").innerHTML =
    lesson.previous_knowledge;
  document.getElementById("previous_lesson").innerHTML = lesson.previous_lesson;
  document.getElementById("behavioural_objective").innerHTML =
    lesson.behavioural_objective;
  document.getElementById("content").innerHTML = lesson.content;
  document.getElementById("presentation").innerHTML = lesson.presentation;
  document.getElementById("evaluation").innerHTML = lesson.evaluation;
  document.getElementById("conclusion").innerHTML = lesson.conclusion;
  document.getElementById("assignment").innerHTML = lesson.assignment;
  document.getElementById("lesson_id").value = lesson.id;
}

function editLessonPlan() {
  document.getElementById("save_lesson_bt").hidden = false;

  lesson_content = document.getElementsByClassName("lesson_plan_content");

  lesson_content.forEach((element) => {
    element.contentEditable = true;
  });
}

function saveLessonPlan(id, status) {
  if (!confirm("You are about to " + status + " the lesson plan")) {
    return 0;
  }
  openSpinnerModal(status);
  fetch(ip + "/api/teacher/save-lesson-plan", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      user_type: "ADMIN",
      status: status,
      id: id,
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      removeSpinnerModal();
      toastr.remove();
      if (data.success) {
        successtoast(data.message);
        getLessonPlan("ALL");
      } else {
        errortoast(data.message);
      }
    })
    .catch((err) => console.log(err));
}

// INVENTORY
function createInventoryItem() {
  document.getElementById("inventory_table").innerHTML =
    `<tr id="new_item_roll">

  <td><span class="badge bg-success"><b>NEW</b></span></td>
  <td id="item" contenteditable="true"> ITEM NAME </td>
  <td id="description" contenteditable="true"> ITEM DESCRIPTION </td>
  <td id="quantity" contenteditable="true"> ITEM QUANTITY </td>
  <td id="">${getDate().split("~")[1]}</td>
  <td id="">${getDate().split("~")[1]}</td>
  <td>


      <a  onclick="saveInventoryItem()" href="#" class="btn btn-primary">
            Save
      </a>
      <a  onclick="document.getElementById('new_item_roll').remove()" href="#" class="btn btn-danger">
            Cancel
      </a>

  </td>
</tr>` + document.getElementById("inventory_table").innerHTML;
}

function saveInventoryItem() {
  var item = document.getElementById("item").innerHTML;
  var description = document.getElementById("description").innerHTML;
  var quantity = document.getElementById("quantity").innerHTML;

  if (description != "" && item != "" && quantity != "") {
    // PUSH TO API
    warningtoast("<b>Processing ... Please wait</b>");
    fetch(ip + "/api/admin/inventory", {
      method: "POST",
      headers: {
        Accept: "application/json",
        school: localStorage["school"],
        "Content-type": "application/json",
        Authorization: "Bearer " + localStorage["token"],
      },
      body: JSON.stringify({
        item: item,
        description: description,
        quantity: quantity,
        date_created: getDate().split("~")[1],
        last_modified: getDate().split("~")[1],
      }),
    })
      .then(function (res) {
        console.log(res.status);
        if (res.status == 401) {
          openAuthenticationModal();
        }
        return res.json();
      })

      .then((data) => {
        toastr.remove();
        if (data.success) {
          successtoast("<b>" + data.message + "</b>");
          // setTimeout(function () {
          getInventory();
          // }, 1000);
        } else {
          errortoast("<b>" + data.message + "</b>");
        }
      })
      .catch((err) => console.log(err));
  } else {
    warningtoast("<b>Please check that compulsory field is not empty.</b>");
  }
}

function getInventory() {
  fetch(ip + "/api/admin/inventory", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      c = 1;
      document.getElementById("inventory_table").innerHTML = ``;
      if (data.length > 0) {
        data.forEach((data) => {
          document.getElementById("inventory_table").innerHTML += `
          <tr ${c % 2 == 0 ? `class="even"` : `class="odd"`}id="${data.id}">
          <td>${c}.</td>
          <td id="item${data.id}">${data.item}</td>
          <td id="description${data.id}">${data.description}</td>
          <td id="quantity${data.id}">${data.quantity}</td>
          <td id="date_created${data.id}">${data.date_created}</td>
          <td id="last_modified${data.id}">${data.last_modified}</td>
          <td>
        
              <a  id="saveUpdateButton${
                data.id
              }" onclick="updateInventoryItem(${
            data.id
          })" href="#" class="btn btn-primary" hidden>
                    Save Update
              </a>
              <a  id="editButton${data.id}" onclick="allowEdit(${
            data.id
          },true)" href="#" class="btn btn-warning">
                    Edit
              </a>
              <a  id="deleteButton${data.id}" onclick="deleteInventoryItem(${
            data.id
          })" href="#" class="btn btn-danger">
                    Delete
              </a>
  
              <a  id="discardButton${data.id}"onclick="allowEdit(${
            data.id
          },false)" href="#" class="btn btn-danger" hidden>
                    Discard Change
              </a>
        
          </td>
        </tr>`;
          c += 1;
        });
      } else {
        document.getElementById(
          "inventory_table"
        ).innerHTML = `NO ITEM IN THE INVENTORY`;
      }
    })
    .catch((err) => console.log(err));
}

function allowEdit(id, action) {
  if (action) {
    document.getElementById("item" + id).setAttribute("contenteditable", true);
    document
      .getElementById("description" + id)
      .setAttribute("contenteditable", true);
    document
      .getElementById("quantity" + id)
      .setAttribute("contenteditable", true);

    // ENABLE
    document.getElementById("saveUpdateButton" + id).hidden = false;
    document.getElementById("discardButton" + id).hidden = false;

    // DISABLE
    document.getElementById("updateButton" + id).hidden = true;
    document.getElementById("deleteButton" + id).hidden = true;
  } else {
    getInventory();
    // document.getElementById("item" + id).setAttribute("contenteditable", false);
    // document
    //   .getElementById("description" + id)
    //   .setAttribute("contenteditable", false);
    // document
    //   .getElementById("quantity" + id)
    //   .setAttribute("contenteditable", false);

    // // DISABLE
    // document.getElementById("saveUpdateButton" + id).hidden = true;
    // document.getElementById("discardButton" + id).hidden = true;

    // // ENABLE
    // document.getElementById("updateButton" + id).hidden = false;
    // document.getElementById("deleteButton" + id).hidden = false;
  }
}

function updateInventoryItem(id) {
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/inventory", {
    method: "PUT",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      id: id,
      item: document.getElementById("item" + id).innerHTML,
      description: document.getElementById("description" + id).innerHTML,
      quantity: document.getElementById("quantity" + id).innerHTML,
      last_modified: getDate().split("~")[1],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        setTimeout(function () {
          getInventory();
        }, 1000);
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function deleteInventoryItem(id) {
  if (!confirm("You are about to delete this Inventory ?")) {
    return 0;
  }
  fetch(ip + "/api/admin/inventory/" + id, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      successtoast(data.message);
      getInventory();
    })
    .catch((err) => console.log(err));
}

// GET TODAY'S DATE
function getDate() {
  var today = new Date();
  var dd = String(today.getDate()).padStart(2, "0");
  var mm = String(today.getMonth() + 1).padStart(2, "0"); //January is 0!
  var yyyy = today.getFullYear();
  time = today.getHours() + ":" + today.getMinutes();
  date = dd + "/" + mm + "/" + yyyy;

  return time + "~" + date;
}

// TEXT TO SPEECH
function say(text) {
  let speech = new SpeechSynthesisUtterance();
  voices = speechSynthesis.getVoices();
  speech.lang = "en-US";
  speech.text = text;
  // speech.voice = voices[1];
  speech.volume = 1;
  speech.rate = 1;
  speech.pitch = 1;

  window.speechSynthesis.speak(speech);
}

// GET SCHOOL DETAILS
function getSchoolDetails() {
  return fetch(ip + "/api/general/school-details", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
    },
  })
    .then(function (res) {
      return res.json();
    })

    .then((data) => {
      console.log(data);
      localStorage.setItem("SCHOOL_NAME", data[0].school_name);
      localStorage.setItem("SCHOOL_ADDRESS", data[0].school_address);
      localStorage.setItem("SCHOOL_PHONE", data[0].school_phone);
      localStorage.setItem("SCHOOL_EMAIL", data[0].school_email);
      localStorage.setItem("SCHOOL_COLOR", data[0].school_color);
    })
    .catch((err) => console.log(err));
}

// LOAD SCHOOL COLOR
function loadSchoolColor() {
  if (localStorage["SCHOOL_COLOR"] != "-") {
    var r = document.querySelector(":root");
    var rs = getComputedStyle(r);
    // alert("The value of --blue is: " + rs.getPropertyValue('--blue'));
    // SET SCHOOL COLOR

    r.style.setProperty(
      "--front-color",
      localStorage["SCHOOL_COLOR"].split("~")[0]
    );
    r.style.setProperty(
      "--back-color",
      localStorage["SCHOOL_COLOR"].split("~")[1]
    );
  }
}

// PAGENATION
function paginateTable() {
  $("#paginate").DataTable();
  $(".dataTables_length").addClass("bs-select");
}

//CHECK PORTAL SUBSCRIPTION
function getPortalSubscription() {
  fetch(ip + "/api/bursary/portal-subscription", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      c = 1;
      document.getElementById("subscription_table").innerHTML = ``;
      if (data.length > 0) {
        for (i in data) {
          document.getElementById("subscription_table").innerHTML += `
                    <tr class='${c % 2 == 0 ? "even" : "odd"}'>
            
                    <td>${c}.</td>
                    <td>${data[i].subscription_id}</td>
                    <td>${data[i].description}</td>  
                    <td><span style="color:white" class="badge ${
                      data[i].status == "NOT PAID"
                        ? `bg-danger`
                        : data[i].status == "USAGE IN-PROGRESS" ||
                          data[i].status == "EXTENDED"
                        ? `bg-warning`
                        : `bg-success`
                    }"><b>${data[i].status}</b></span></td>
                    <td>${formatNumber(parseInt(data[i].amount))}</td>
                    <td>   
                      ${
                        data[i].status == "NOT PAID" ||
                        data[i].status == "EXTENDED"
                          ? `<a  id="" onclick="payWithPaystack('${data[i].id}',
                          '${data[i].amount}',
                          '${data[i].subscription_id}',
                          '${data[i].description}'
                        )" href="#" class="btn btn-primary">
                                 Pay Now
                            </a>`
                          : ``
                      }
                    </td>
                   </tr>
                    `;
          c = c + 1;

          if (data[i].status == "NOT PAID") {
            payWithPaystack(
              data[i].id,
              data[i].amount,
              data[i].subscription_id,
              data[i].description
            );
          }
        }
      } else {
        document.getElementById(
          "subscription_table"
        ).innerHTML = `NO DATA FOUND`;
      }
    })
    .catch((err) => console.log(err));
}

function checkPortalSubscription() {
  fetch(ip + "/api/bursary/portal-subscription", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      for (i in data) {
        if (data[i].status == "NOT PAID") {
          alert("YOU HAVE AN UNPAID PORTAL USAGE");
          window.parent.location.assign(
            domain + "/admin/portal-subscription.html"
          );
          payWithPaystack(
            data[i].id,
            data[i].amount,
            data[i].subscription_id,
            data[i].description
          );
        }
      }
    })
    .catch((err) => console.log(err));
}

async function payWithPaystack(id, amount, subscription_id, description) {
  await getStoredCredential();
  var handler = PaystackPop.setup({
    key: localStorage["PSPK"], //put your public key here
    email: localStorage["SCHOOL_EMAIL"], //put your customer's email here
    amount: amount * 100, //amount the customer is supposed to pay
    currency: "NGN",
    metadata: {
      custom_fields: [
        {
          display_name: localStorage["SCHOOL_NAME"],
          variable_name: localStorage["SCHOOL_NAME"],
          value: localStorage["SCHOOL_PHONE"], //customer's mobile number
        },
      ],
    },
    callback: function (response) {
      console.table(response);

      //after the transaction have been completed

      //make post call  to the server with to verify payment
      //UPDATE THE SUBCRIPTION TABLE
      fetch(
        "https://api.paystack.co/transaction/verify/" + response.reference,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            "Content-type": "application/json",
            Authorization: "Bearer " + localStorage["PSSK"],
          },
        }
      )
        .then(function (res) {
          return res.json();
        })

        .then((resp) => {
          console.table(resp);
          if (resp.data.status == "success") {
            //UPDATE THE SUBCRIPTION TABLE
            warningtoast("Recording payment ... please wait");
            fetch(ip + "/api/bursary/portal-subscription", {
              method: "PUT",
              headers: {
                Accept: "application/json",
                school: localStorage["school"],
                "Content-type": "application/json",
                Authorization: "Bearer " + localStorage["token"],
              },
              body: JSON.stringify({
                id: id,
                subscription_id: subscription_id + "-" + response.reference,
                amount: amount,
                description: description,
              }),
            })
              .then(function (res) {
                console.log(res.status);
                if (res.status == 401) {
                  openAuthenticationModal();
                }
                return res.json();
              })
              .then((data) => {
                if (data.success) {
                  toastr.remove();
                  successtoast(data.message);
                  localStorage.removeItem("PSSK");
                  localStorage.removeItem("PSPK");
                  getPortalSubscription();
                } else {
                  errortoast(data.message);
                }
              })
              .catch((err) => console.log(err));
          } else {
            errortoast("TRANSACTION FAILED");
          }
        })
        .catch((err) => console.log(err));
      //using transaction reference as post data
    },
    onClose: function () {
      //when the user close the payment modal
      alert("Transaction cancelled");
    },
  });
  handler.openIframe(); //open the paystack's payment modal
}

//GET CREDENTIALS
function getStoredCredential() {
  fetch(ip + "/api/general/stored-credential", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      localStorage.setItem("PSPK", data.PSPK);
      localStorage.setItem("PSSK", data.PSSK);
    })
    .catch((err) => console.log(err));
}
// RESET ACCOUNT
function resetAccount(user_type, id) {
  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/reset-account", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      user_type: user_type,
      id: id,
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

// ID CARD GENERATOR
async function generateIDCard() {
  document.getElementById("idcard_list").innerHTML = ``;

  user_type = document.getElementById("user_type_card").value;
  if (user_type == "") {
    alert("WHO DO YOU WANT TO GENERATE ID CARD FOR ?");
    return 0;
  } else {
    user_type = document.getElementById("user_type_card").value;
  }

  user_class_sector = document.getElementById("user_class_sector").value =
    document.getElementById("user_class_sector").value;

  document.getElementById("generate_idcard").innerHTML = `<i
      class="fa fa-spinner fa-spin"></i> Generating Cards Please wait ...`;

  document.getElementById("generate_idcard").disabled = true;

  await getSchoolDetails();
  // STUDENT_IMAGE
  user_image =
    domain + "/backend/storage/app/public/fileupload/" + localStorage["school"];

  // MINI SCHOOL LOGO
  school_logo_mini =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    `/school_logo_mini.png?timestamp=${timestamp}`;

  if (user_type == "STUDENT") {
    user_image = user_image + "/student/";
  } else {
    user_image = user_image + "/staff/";
  }

  response = user_type == "STUDENT" ? getAllStudent() : getAllStaff();
  json_to_generate_qr = [];
  c = 1;
  response.then(function (data) {
    document.getElementById("generate_idcard").innerHTML = `Generate Card`;

    // CREATE TEMPLATE
    for (i in data) {
      if (
        user_type == "STUDENT" &&
        (data[i].class == null ||
          data[i].class == "GRADUATED" ||
          data[i].profile_status == "DISABLED")
      ) {
        continue;
      }

      if (user_type == "TEACHER" && data[i].profile_status == "DISABLED") {
        continue;
      }

      userId = user_type == "STUDENT" ? data[i].student_id : data[i].teacher_id;

      document.getElementById(
        "idcard_list"
      ).innerHTML += `<div style="margin-top: 20px;" class="container">
      <div class="padding">
        <div class="font">
          <div class="top">
            <b>
              <h4 id="school_name"
                style="text-align: center; font-weight: bold; font-family: Poppins; color:white !important; margin-bottom: 0%; padding: 5px;">
                ${localStorage["SCHOOL_NAME"]}
              </h4>
            </b>
            <div
              style="display: flex; justify-content: center; margin-top: 0px; margin-bottom: 100px;">
              <img id="school_logo_mini" style="padding: 0%;" src="${school_logo_mini}" width="px">
            </div>


            <img id="user_image"
              style="border-color: white; border-style: solid;padding: 0%; margin-top: 5px;"
              src="${
                user_type == " STUDENT"
                  ? user_image + userId + `.png?timestamp=${timestamp}`
                  : user_image + userId + `.png?timestamp=${timestamp}`
              }" width="">


          </div>
          <div class="bottom">
            <div style="margin-bottom:5px">
              <p id="full_name" style="margin-bottom: 1px; font-family: Poppins; font-style: bold
                  ;color: black;">${
                    data[i].first_name + " " + data[i].last_name
                  }</p>
              <p id="id" style="margin-bottom: 1px; color: black; ">${userId}
        }</p>

              <small>
                <p id="gender" style="margin-bottom: 5px; color: black; font-size: 15px;">
                  ${data[i].gender}</p>
              </small>

            </div>
            <br>


              <div style="display: flex; justify-content: center; margin-top: 0px">
                <img id="school_logo_mini"
                  style="border-color: white; border-style: solid;padding: 0%;" src=""
                  width="px">
              </div>

              <div style="margin-top: 0.5px;margin-bottom: 210px;">
                <h5 id="user_type" style="font-family: Poppins
                  ;color: black; text-align: center;">${
                    user_type == "STUDENT" ? "STUDENT" : "STAFF"
                  }</h5>
              </div>

          </div>
        </div>
      </div>
      <div class="back">
        <h1 style="margin-bottom: 0; font-family: Poppins
          ;" class="Details">INFORMATION</h1>
        <hr style="background-color: white !important;">
          <small>
            <h6 style="text-align: center;color: white !important; margin-bottom: 2%;">SCAN HERE<br>
            </h6>
          </small>
          <div style="margin-top: 0%;" class="qrcode">
            <div style="display: flex; justify-content: center; text-align: center;" id="IDQR${
              data[i].id
            }">
            </div>
          </div>
          <div class="details-info">
            <h6 style="text-align: center;color: white !important;">if found please return to
            </h6>
            <h6 id="school_address"
              style="text-align: center;color: white !important; margin-bottom: 10px;">
              ${localStorage["SCHOOL_ADDRESS"]}</h6>

          </div>
      </div>
    </div>
    <div style="break-after:page"></div>
    `;

      json_to_generate_qr.push(data[i]);

      c = c + 1;
    }
    makeQRCode(json_to_generate_qr, user_type);
  });
}

async function generateIDCard2() {
  document.getElementById("idcard_list").innerHTML = ``;
  user_type = document.getElementById("user_type_card").value;
  if (user_type == "") {
    alert("WHO DO YOU WANT TO GENERATE ID CARD FOR ?");
    return 0;
  } else {
    user_type = document.getElementById("user_type_card").value;
  }

  user_class_sector = document.getElementById("user_class_sector").value =
    document.getElementById("user_class_sector").value;

  document.getElementById("generate_idcard").innerHTML = `<i
      class="fa fa-spinner fa-spin"></i> Generating Cards Please wait ...`;

  document.getElementById("generate_idcard").disabled = true;

  await getSchoolDetails();
  // STUDENT_IMAGE
  user_image =
    domain + "/backend/storage/app/public/fileupload/" + localStorage["school"];

  // MINI SCHOOL LOGO
  school_logo_mini =
    domain +
    "/backend/storage/app/public/fileupload/" +
    localStorage["school"] +
    `/school_logo_mini.png?timestamp=${timestamp}`;

  if (user_type == "STUDENT") {
    user_image = user_image + "/student/";
  } else {
    user_image = user_image + "/staff/";
  }

  response = user_type == "STUDENT" ? getAllStudent() : getAllStaff();
  json_to_generate_qr = [];
  c = 1;
  response.then(function (data) {
    document.getElementById("generate_idcard").innerHTML = `Generate Card`;

    // CREATE TEMPLATE
    for (i in data) {
      if (
        user_type == "STUDENT" &&
        (data[i].class == null ||
          data[i].class == "GRADUATED" ||
          data[i].profile_status == "DISABLED")
      ) {
        continue;
      }

      if (user_type == "TEACHER" && data[i].profile_status == "DISABLED") {
        continue;
      }

      userId = user_type == "STUDENT" ? data[i].student_id : data[i].teacher_id;

      //console.log("USER-ID .... " + userId);

      document.getElementById(
        "idcard_list"
      ).innerHTML += `<div style="margin-top: 20px;" class="container">
      <div class="padding">
        <div class="font">
          <div class="top">
            <b>
              <h4 id="school_name"
                style="text-align: center; font-weight: bold; font-family: Poppins; color:white !important; margin-bottom: 0%; padding: 5px;">
                ${localStorage["SCHOOL_NAME"]}
              </h4>
            </b>


            <img id="user_image"
              style="border-color: white; border-style: solid;padding: 0%; margin-top: 5px;"
              src="${user_image + userId + `.png?timestamp=${timestamp}`}
        }" width="">


          </div>
          <div class="bottom">
            <div style="margin-bottom:5px">
              <p id="full_name" style="margin-bottom: 1px; font-family: Poppins; font-style: bold
                  ;color: black;">${
                    data[i].first_name + " " + data[i].last_name
                  }</p>
              <p id="id" style="margin-bottom: 1px; color: black; ">${userId}</p>

              <small>
                <p id="gender" style="margin-bottom: 5px; color: black; font-size: 15px;">
                  ${data[i].gender}</p>
              </small>

            </div>
            <br>

              <div
                style="display: flex; justify-content: center; margin-top: 0px">
                <img id="school_logo_mini" style="padding: 0%;" src="${school_logo_mini}" width="px">
              </div>


              <div style="margin-top: 0.5px;margin-bottom: 210px;">
                <h5 id="user_type" style="font-family: Poppins
                  ;color: black; text-align: center;">${
                    user_type == "STUDENT" ? "STUDENT" : "STAFF"
                  }</h5>
              </div>

          </div>
        </div>
      </div>
      <div class="back">
        <h1 style="margin-bottom: 0; font-family: Poppins
          ;" class="Details">INFORMATION</h1>
        <hr style="background-color: white !important;">
          <small>
            <h6 style="text-align: center;color: white !important; margin-bottom: 2%;">SCAN HERE<br>
            </h6>
          </small>
          <div style="margin-top: 0%;" class="qrcode">
            <div style="display: flex; justify-content: center; text-align: center;" id="IDQR${
              data[i].id
            }">
            </div>
          </div>
          <div class="details-info">
            <h6 style="text-align: center;color: white !important;">if found please return to
            </h6>
            <h6 id="school_address"
              style="text-align: center;color: white !important; margin-bottom: 10px;">
              ${localStorage["SCHOOL_ADDRESS"]}</h6>

          </div>
      </div>
    </div>
    <div style="break-after:page"></div>
    `;

      json_to_generate_qr.push(data[i]);

      c = c + 1;
    }
    makeQRCode(json_to_generate_qr, user_type);
  });
}

async function makeQRCode(data, user_type) {
  //  QR CODE
  for (i in data) {
    var QRDATA =
      user_type == "STUDENT"
        ? "StudentATDCard~" +
          data[i].id +
          "~" +
          data[i].class.id +
          "~" +
          data[i].first_name
        : "TeacherATDCard~" + data[i].id + "~" + data[i].first_name;

    var qrdiv = "IDQR" + data[i].id;
    qrcode = new QRCode(qrdiv, {
      text: QRDATA,
      width: 128,
      height: 128,
      colorDark: "#000000",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.H,
    });
  }
}

// RESULT UPLOAD
function getAllstudentForSubjectResultUpload(refresh) {
  document.getElementById("proceed").innerHTML = `<i
  class="fa fa-spinner fa-spin"></i> Processing ...`;
  fetch(ip + "/api/teacher/student-registered", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      subject_id: document.getElementById("subject_class").value,
      session: document.getElementById("session_term").value.split("-")[0],
      term: document.getElementById("session_term").value.split("-")[1],
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      // CLEAR RESUL LIST
      result_list = {};

      document.getElementById("proceed").innerHTML = "Proceed";
      console.log(data);

      document.getElementById("class_summary").innerHTML =
        "<b>CLASS SUMMARY FOR " +
        document.getElementById("subject_class").options[
          document.getElementById("subject_class").selectedIndex
        ].text +
        "</b>";

      document.getElementById("student_registered").innerHTML = ``;
      // RESULT SUMMARY
      document.getElementById("ave").innerHTML = parseFloat(data.avg).toFixed(
        0
      );
      document.getElementById("min").innerHTML = data.min;
      document.getElementById("max").innerHTML = data.max;
      var c = 1;

      // POPULATE THE TABLE HEADERS
      document.getElementById("upload_result_header").innerHTML = ``;
      for (i in data.settings) {
        if (data.settings[i].status == "hidden") {
          continue;
        }
        document.getElementById(
          "upload_result_header"
        ).innerHTML += `<th>${data.settings[i].header}</th>`;
      }

      if (data.result.length > 0) {
        for (i in data.result) {
          document.getElementById("student_registered").innerHTML += `
            <tr  ${c % 2 == 0 ? `class="even"` : `class="odd"`}>

            <td ${data.settings.sn.status}> ${c}.</td>
            <td ${data.settings.fullname.status} > ${
            data.result[i].student.first_name +
            " " +
            data.result[i].student.middle_name +
            " " +
            data.result[i].student.last_name
          }</td>
            
            <td ${
              data.settings.first_test.status
            }   class="allownumeric" oninput="scoreLimit(this); addToResultList('${
            data.result[i].id
          }','first_ca',this.innerHTML)" contenteditable="true" >${
            data.result[i].first_ca
          }</td>

            <td ${
              data.settings.second_test.status
            }  oninput="scoreLimit(this); addToResultList('${
            data.result[i].id
          }','second_ca',this.innerHTML)" contenteditable="true">${
            data.result[i].second_ca
          }</td>

            <td ${
              data.settings.note_ass.status
            }  oninput="scoreLimit(this); addToResultList('${
            data.result[i].id
          }','note_assignment',this.innerHTML)" contenteditable="true">${
            data.result[i].note_assignment
          }</td>

             <td ${
               data.settings.cbt.status
             }  oninput="scoreLimit(this); addToResultList('${
            data.result[i].id
          }','cbt',this.innerHTML)" contenteditable="true">${
            data.result[i].cbt
          }</td>

             <td ${
               data.settings.project.status
             }  oninput="scoreLimit(this); addToResultList('${
            data.result[i].id
          }','project',this.innerHTML)" contenteditable="true">${
            data.result[i].project
          }</td>

             <td ${
               data.settings.exam.status
             }  oninput="scoreLimit(this); addToResultList('${
            data.result[i].id
          }','examination',this.innerHTML)" contenteditable="true">${
            data.result[i].examination
          }</td>

            <td ${
              data.settings.total.status
            }  style="font-size:20px; font-style:bold;"><b>${
            data.result[i].total
          }</b></td>


            <td ${data.settings.grade.status} >  
              <div class="select">
                  <select onChange="addToResultList('${
                    data.result[i].id
                  }','grade',this.value)" id="standard-select" id="grade" value="${
            data.result[i].grade == "-"
              ? "Select Grade"
              : `${data.result[i].grade}`
          }" class="select2">
                  <option value="<b>${
                    data.result[i].grade == `-`
                      ? `-`
                      : `${data.result[i].grade}`
                  }</b>">${
            data.result[i].grade == "-"
              ? "Select Grade"
              : `${data.result[i].grade}`
          }</option>
            ${
              // <option value="A">A</option>
              // <option value="B">B</option>
              // <option value="C">C</option>
              // <option value="D">D</option>
              // <option value="E">E</option>
              // <option value="F">F</option>
              ``
            }
                  </select>
            
                <span class="focus"></span>
              <div>
            </td>


            <td ${data.settings.remark.status} > 
            <div class="select">
                <select onChange="addToResultList('${
                  data.result[i].id
                }','remark',this.value)" id="standard-select" id="remark" value="<b>${
            data.result[i].grade == "-"
              ? "Select Remark"
              : `${data.result[i].remark}`
          }</b>" class="select2">
                <option value="${
                  data.result[i].remark == `-`
                    ? `-`
                    : `${data.result[i].remark}`
                }">${
            data.result[i].remark == "-"
              ? "Select Remark"
              : `${data.result[i].remark}`
          }</option>
                ${
                  //<option value="EXCELLENT">EXCELLENT</option>
                  // <option value="VERY GOOD">VERY GOOD</option>
                  // <option value="GOOD">GOOD</option>
                  // <option value="FAIR">FAIR</option>
                  // <option value="POOR">POOR</option>
                  // <option value="VERY POOR">VERY POOR</option>
                  ``
                }
                </select>
                <span class="focus"></span>
              <div>
            </td>
            
            

        </tr>`;
          c = c + 1;
        }
      }
    })
    .catch((err) => console.log(err));
}

function uploadResult(id, result_type, score) {
  if (result_type == "grade" || result_type == "remark") {
    document.getElementById("result_upload_style_grade_remark").innerHTML = `
    :root {
      --select-border: #777;
      --select-focus: #fc8c03;
      --select-arrow: var(--select-border);
  }`;
  } else {
    document.getElementById("result_upload_style").innerHTML = `
    [contenteditable] {

      outline-color: #fc8c03;
    }`;
  }

  fetch(ip + "/api/teacher/upload-result", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      id: id,
      result_type: result_type,
      score: score,
    }),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      if (data.success) {
        if (result_type == "grade" || result_type == "remark") {
          document.getElementById(
            "result_upload_style_grade_remark"
          ).innerHTML = `
          :root {
            --select-border: #777;
            --select-focus: #105c05;
            --select-arrow: var(--select-border);
        }`;
        } else {
          document.getElementById("result_upload_style").innerHTML = `
          [contenteditable] {
          
            outline-color: #105c05;
          }`;
          getAllstudentForSubjectResultUpload(true);
        }
      }
    })
    .catch((err) => console.log(err));

  console.log(score);
}

function addToResultList(id, result_type, score) {
  let result_obj = {};

  // CHECK IF KEY EXIST
  if (result_list[id]) {
    result_list[id][result_type] = score;
  } else {
    result_obj[result_type] = score;
    result_list[id] = result_obj;
  }
  console.log(result_list);
}

function uploadBulkResult() {
  if (Object.keys(result_list).length === 0) {
    errortoast("No result found");
    return 0;
  }
  warningtoast("Uploading result please wait ...");
  fetch(ip + "/api/teacher/upload-result/bulk", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify(result_list),
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast(data.message);
        getAllstudentForSubjectResultUpload(true);
      } else {
        errortoast(data.message);
      }
    })
    .catch((err) => console.log(err));
}

// CUSTOM SUBJECT CLASS
function loadCustomSubjectClass(getLessonNote = true) {
  fetch(ip + "/api/admin/all-subject", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      document.getElementById("subject_class").innerHTML = "";
      for (i in data) {
        document.getElementById(
          "subject_class"
        ).innerHTML += `<option value="${data[i].id}">${data[i].subject_name} (${data[i].class.class_name})</option>`;
      }

      if (getLessonNote) {
        getLessonPlan("ALL");
      }

      subjects = document.getElementById("subject_class");
      localStorage.setItem(
        "lp_subject_class",
        subjects.options[subjects.selectedIndex].text
      );
    })
    .catch((err) => console.log(err));
}

// CUSTOM SESSION TERM
function loadCustomSessionTerm() {
  term = ["THIRD TERM", "SECOND TERM", "FIRST TERM"];

  fetch(ip + "/api/general/all-session/DESC", {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then(function (res) {
      console.log(res.status);
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })

    .then((data) => {
      document.getElementById("session_term").innerHTML = `<option value="${
        localStorage["current_session"] + "-" + localStorage["current_term"]
      }">${
        localStorage["current_session"] + " - " + localStorage["current_term"]
      }</option>`;
      data.forEach((sessions) => {
        term.forEach((term) => {
          document.getElementById(
            "session_term"
          ).innerHTML += `<option value="${sessions.session + "-" + term}">${
            sessions.session + " - " + term
          }</option>`;
        });
      });
    })
    .catch((err) => console.log(err));
}

function downloadAsPDF(container) {
  const file = this.document.getElementById(container);
  var opt = {
    // margin: 1,
    // filename: "idcards.pdf",
    // image: { type: "png", quality: 0.98 },
    // html2canvas: { scale: 2 },
    // jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
    margin: 0,
    filename: "time_sheet_report.pdf",
    image: { type: "jpeg", quality: 0.2 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: "in", format: "a4", orientation: "p" },
  };
  html2pdf().from(file).set(opt).save();
}

function print() {
  var divContents = document.getElementById("idcard_list").innerHTML;
  var head = document.getElementById("common-library").innerHTML;
  // console.log(divContents);
  var a = window.open("", "", "height=1000, width=1000");
  a.document.write("<html>");
  a.document.write(head);
  a.document.write(
    `<style>
        :root {
          --front - color: ${localStorage["SCHOOL_COLOR"].split("~")[0]};
        --back-color: ${localStorage["SCHOOL_COLOR"].split("~")[1]};
        }
      </style>`
  );
  a.document.write(divContents);
  a.document.write(`</body></html>`);
  a.print();
  a.document.close();
}

function print1(section) {
  var divContents = document.getElementById(section).innerHTML;
  var head = document.getElementById("common-library").innerHTML;
  console.log(divContents);
  var a = window.open("", "", "height=1000, width=1000");
  a.document.write("<html>");
  a.document.write(head);
  a.document.write(`<body style="font-family: Poppins; font-weight: bold;">`);
  a.document.write(divContents);
  a.document.write(`
  </body>
  </html>`);
  a.print();
  a.document.close();
}

// RESULT UPLOAD DEBOUCER
// DEBOUNCER
function debounce(func, timeout = 2000) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      func.apply(this, args);
    }, timeout);
  };
}

const uploadResultDebouncer = debounce((id, result_type, score) =>
  uploadResult(id, result_type, score)
);

// COUNT ARRAY DISTINT VALUE
function countDistinct(arr, n) {
  let res = 1;

  // Pick all elements one by one
  for (let i = 1; i < n; i++) {
    let j = 0;
    for (j = 0; j < i; j++) if (arr[i] === arr[j]) break;

    // If not printed earlier, then print it
    if (i === j) res++;
  }
  return res;
}

function scoreLimit(element) {
  var max_chars = 2;
  if (element.innerHTML.length > max_chars) {
    element.innerHTML = element.innerHTML.substr(0, max_chars);
    element.blur();
  }
}

$(document).click(function (e) {
  if (!$(e.target).closest("#authenticationModal").length) {
    var modalExist = parent.document.getElementById("authenticationModal");
    if (modalExist != null) {
      modalExist.remove();

      parent.document.querySelectorAll(".modal-backdrop").forEach((el) => {
        console.log(el);
        el.remove();
      });
    }
  }

  spinnerModal = parent.document.getElementById("spinnerModal");
  authenticationModal = parent.document.getElementById("authenticationModal");
  if (spinnerModal == null && authenticationModal == null) {
    const backdrop = document.getElementsByClassName(
      "modal-backdrop fade show"
    );
    Array.from(backdrop).forEach(function (bd) {
      bd.remove();
    });
  }
  document.body.style.overflow = "auto";
});

// DEVICE TOKEN
async function sendTokenToServer(deviceToken, user_type, id) {
  return fetch(ip + "/api/device-token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-type": "application/json",
      school: localStorage["school"],
    },
    body: JSON.stringify({
      id: id,
      device_token: deviceToken,
      user_type: user_type,
    }),
  })
    .then(function (res) {
      return res.json();
    })

    .then((data) => {
      console.log(data);
      successtoast("Device registered successfully");
    })
    .catch((err) => console.log(err));
}

// RE - AUTHENTICATION MODAL
function openAuthenticationModal() {
  modal = `<div class="modal fade" id="authenticationModal" tabindex="-1" role="dialog"
aria-labelledby="endModalTitle" aria-hidden="true" data-backdrop="static" data-keyboard="false">
<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable" role="document">
    <div class="modal-content">
        <div class="modal-header">
            <h4 style="font-family: Poppins; font-weight: bold;"
                class="modal-title col-12 text-center" id="authenticationModalTitle">
                <b>Session Timeout !</b>
            </h4>

        </div>
        <div class="modal-body text-center">
            <div class="row">
                <div class="col-lg-12 img-box">
                    <img src="../asset/images/login-banner.png" alt="">
                </div>
                <div class="col-lg-12 no-padding">
                    <div class="login-box">
                        <link rel="stylesheet" type="text/css" href="../asset/css/style.css" />
                        <link href="../assets/css/lib/toastr/toastr.min.css" rel="stylesheet">
                        <link href="../assets/css/lib/sweetalert/sweetalert.css" rel="stylesheet">
                        <div style="display: flex;
                        justify-content: center;" class="row">

                            <b>
                                <h3 style="font-weight: bold; font-family: Rowdies; color:#051f3e;">
                                    <i style="color: #051f3e;"
                                        class="fas fa-graduation-cap fa-xs"></i>
                                    SMARTSCHOOLHUB.net
                                </h3>
                            </b>

                        </div>
                        <br>

                        <h5 style="color: #ff9d01; font-family: Poppins; font-weight: bold;">Hi
                           ${localStorage["username"]},</script> please
                            signin
                            to continue
                        </h5>
                       <form autocomplete="off">   
                            <label for=""><i class="fas fa-unlock-alt"></i> Password</label>
                            <div class="login-row row no-margin">
                               
                                <input id="password" type="password" autocomplete="new-password"
                                    class="form-control form-control-sm">
                                    <br>
                                    <small id="togglePass" style="cursor:pointer; font-style:bold">Show password</small>
                            </div>
                        </form>    
                        <br>
                        <a  style="float: right; color: red;" href="./index.html">Log out</a>


                        <div class="login-row btnroo row no-margin">
                            <button id="signin" onclick="reAuth()"
                                class="btn btn-primary btn-sm ">Sign
                                In</button>
                        </div>

                        <br />

                    </div>
                    <footer class="footer">
                        <div style="display: flex;
                        justify-content: center;" class="copyright">© <a  style="color: #051f3e;"
                                href="../#"><b>
                                    Dextroux Technologies</b></a></div>
                    </footer>
                </div>

            </div>
            <script>
                const password = document.querySelector('#password');
                togglePass.addEventListener('click', function (e) {
                    // toggle the type attribute
                    const type = password.getAttribute('type') === 'password' ? 'text' : 'password';
                    password.setAttribute('type', type);
                    parent.document.getElementById('togglePass').innerHTML = parent.document.getElementById('togglePass').innerHTML == 'Show password' ? 'Hide password' : 'Show password';
                })
            </script>
            <script src="../assets/js/lib/toastr/toastr.min.js"></script>
            <script src="../assets/js/lib/toastr/toastr.init.js"></script>
            <script src="../assets/js/lib/sweetalert/sweetalert.min.js"></script>
            <script src="../assets/js/lib/sweetalert/sweetalert.init.js"></script>
        </div>
    </div>
</div>
</div>
`;

  authenticationModal = parent.document.getElementById("authenticationModal");
  if (authenticationModal != null) {
    return 0;
  }

  // JQUERY LIBRARY
  //document.body.innerHTML += `<script src="../js/jquery-3.3.1.min.js"></script>`;

  parent.$("body").append(modal);
  parent
    .$("#authenticationModal")
    .modal({ backdrop: "static", keyboard: false });
  parent.$("#authenticationModal").modal("show");
}

function openSpinnerModal(message) {
  if (!navigator.onLine) {
    return 0;
  }
  modal = `<div class="modal fade" id="spinnerModal" tabindex="-1" role="dialog"
        aria-labelledby="endModalTitle" aria-hidden="true" data-backdrop="static" data-keyboard="false">
        <div class="modal-dialog modal-dialog-centered" role="document">
          <div class="modal-content">
            <div class="modal-body text-center">
              <div class="spinner-grow text-primary" role="status">
                <span class="sr-only">Loading...</span>
              </div>
              <div class="spinner-grow text-secondary" role="status">
                <span class="sr-only">Loading...</span>
              </div>
              <div class="spinner-grow text-success" role="status">
                <span class="sr-only">Loading...</span>
              </div>
              <div class="spinner-grow text-danger" role="status">
                <span class="sr-only">Loading...</span>
              </div>
              <div class="spinner-grow text-warning" role="status">
                <span class="sr-only">Loading...</span>
              </div>
              <div class="spinner-grow text-info" role="status">
                <span class="sr-only">Loading...</span>
              </div>
              <div class="spinner-grow text-light" role="status">
                <span class="sr-only">Loading...</span>
              </div>
              <div class="spinner-grow text-dark" role="status">
                <span class="sr-only">Loading...</span>
              </div>
            </div>

            <h4 style="font-family: Poppins; font-weight: bold;"
              class="modal-title col-12 text-center" id="spinnerModalTitle">
              <b>${message != null || message != "" ? message : ``}</b><br />
              <b>Processing ...</b>
            </h4>
            <br>
          </div>
        </div>
      </div>
      `;

  spinnerModal = parent.document.getElementById("spinnerModal");
  if (spinnerModal != null) {
    return 0;
  }

  parent.$("body").append(modal);
  parent.$("#spinnerModal").modal({ backdrop: "static", keyboard: false });
  parent.$("#spinnerModal").modal("show");
}

function removeSpinnerModal() {
  spinnerModal = parent.document.getElementById("spinnerModal");
  if (spinnerModal != null) {
    parent.$("#spinnerModal").modal("hide");
    parent.document.getElementById("spinnerModal").remove();
  }

  const backdrop = document.querySelector(".modal-backdrop fade show");
  if (backdrop) {
    parent.backdrop.remove();
  }
}

function collapseSidebar() {
  if (
    navigator.userAgent.match(/Android/i) ||
    navigator.userAgent.match(/webOS/i) ||
    navigator.userAgent.match(/iPhone/i) ||
    // navigator.userAgent.match(/iPad/i) ||
    navigator.userAgent.match(/iPod/i) ||
    navigator.userAgent.match(/BlackBerry/i) ||
    navigator.userAgent.match(/Windows Phone/i)
  ) {
    // MOBILE
    a = true;
  } else {
    // DESKTOP
    wrapper = document.getElementById("wrapper");
    if (wrapper != null) {
      if ((wrapper.className = "wrapper bg-ash")) {
        wrapper.className = "wrapper bg-ash sidebar-collapsed";
        if (document.getElementById("logo").innerHTML != "") {
          changeLogo();
        }
      }
    }
  }
}

// TOAST
function successtoast(message, time) {
  toastr.success(message, "", {
    timeOut: time,
    closeButton: true,
    debug: false,
    newestOnTop: true,
    progressBar: true,
    positionClass: "toast-top-center",
    preventDuplicates: true,
    onclick: null,
    showDuration: "300",
    hideDuration: "1000",
    extendedTimeOut: "1000",
    showEasing: "swing",
    hideEasing: "linear",
    showMethod: "fadeIn",
    hideMethod: "fadeOut",
    tapToDismiss: false,
  });
}
function warningtoast(message, time) {
  toastr.warning(message, "", {
    positionClass: "toast-top-center",
    timeOut: 10000,
    closeButton: true,
    debug: false,
    newestOnTop: true,
    progressBar: true,
    preventDuplicates: true,
    onclick: null,
    showDuration: "300",
    hideDuration: "1000",
    extendedTimeOut: "1000",
    showEasing: "swing",
    hideEasing: "linear",
    showMethod: "fadeIn",
    hideMethod: "fadeOut",
    tapToDismiss: false,
  });
}
function errortoast(message, time) {
  toastr.error(message, "", {
    positionClass: "toast-top-center",
    timeOut: time,
    closeButton: true,
    debug: false,
    newestOnTop: true,
    progressBar: true,
    preventDuplicates: true,
    onclick: null,
    showDuration: "300",
    hideDuration: "1000",
    extendedTimeOut: "1000",
    showEasing: "swing",
    hideEasing: "linear",
    showMethod: "fadeIn",
    hideMethod: "fadeOut",
    tapToDismiss: false,
  });
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (event) => {
    const data = event.data;
    if (data.success) {
      successtoast(data.message);
    } else {
      errortoast(data.message);
    }
  });
}

// // Select the <body> element
// const body = document.querySelector("body");

// // Create a new MutationObserver instance
// const observer = new MutationObserver((mutations) => {
//   mutations.forEach((mutation) => {
//     mutation.addedNodes.forEach((node) => {
//       if (node.nodeType === Node.ELEMENT_NODE) {
//         // Get the class value of the new element
//         const classValue = node.className;

//         // Get the new element itself
//         const newElement = node.querySelector(".new-class");

//         if (classValue.includes("modal-backdrop fade show")) {
//           spinnerModal = parent.document.getElementById("spinnerModal");
//           authenticationModal = parent.document.getElementById(
//             "authenticationModal"
//           );
//           if (spinnerModal == null && authenticationModal == null) {
//             const backdrop = document.querySelector(
//               ".modal-backdrop fade show"
//             );
//             if (backdrop) {
//               parent.backdrop.remove();
//             }
//           }
//         }

//         console.log(
//           `${node.tagName} element with class "${classValue}" added to the <body> element`
//         );
//         console.log(
//           `New element with class "new-class" added to the <body> element:`,
//           newElement
//         );
//       }
//     });
//   });
// });

// // Configure the observer to watch for changes to the <body> element
// const observerConfig = {
//   childList: true, // Watch for changes to the list of child nodes
//   subtree: true, // Watch for changes to the entire subtree of the <body> element
//   characterData: true, // Watch for changes to the text content of the <body> element
// };

// // Start observing the <body> element for changes
// observer.observe(body, observerConfig);
//

//NOTIFICATION DIALOG

function notificationDialog(title, message) {
  // Create the modal HTML
  const modalHTML = `
    <div class="notification-modal" id="notificationModal">
        <div class="notification-header">
            <i class="fas fa-comment-dots notification-icon"></i>
            <span class="notification-title">${title}</span>
            <button class="close-btn" onclick="closeNotification()">&times;</button>
        </div>
        <div class="notification-body">
            <p>${message}</p>
        </div>
        <div class="notification-footer">
            <button class="action-btn" onclick="handleAction()">View Messages</button>
        </div>
    </div>
    `;

  // Append to body
  $("body").append(modalHTML);

  // Show the modal
  $("#notificationModal").fadeIn(300);

  // Auto-close after 10 seconds
  setTimeout(() => {
    if ($("#notificationModal").is(":visible")) {
      closeNotification();
    }
  }, 20000);
}

// Close function
function closeNotification() {
  $("#notificationModal").fadeOut(300, function () {
    $(this).remove();
  });
}

// Action handler
function handleAction() {
  alert("Redirecting to messages...");
  closeNotification();
  // Add your actual action here
}

// CSS (should be in your stylesheet or head section)
function addNotificationStyles() {
  const style = `
        <style>
          .notification-modal {
            display: none;
          position: fixed;
          bottom: 20px;
          right: 20px;
          width: 300px;
          background-color: white;
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          z-index: 1000;
          font-family: 'Poppins', sans-serif;
          overflow: hidden;
        }
          .notification-header {
            display: flex;
          align-items: center;
          padding: 12px 15px;
          background-color: #051f3e;
          color: white;
        }
          .notification-icon {
            margin - right: 10px;
          font-size: 20px;
        }
          .notification-title {
            font - weight: bold;
          flex-grow: 1;
        }
          .close-btn {
            background: none;
          border: none;
          color: white;
          font-size: 16px;
          cursor: pointer;
        }
          .notification-body {
            padding: 15px;
          color: #333;
        }
          .notification-footer {
            padding: 10px 15px;
          text-align: right;
          border-top: 1px solid #eee;
        }
          .action-btn {
            background - color: #051f3e;
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 4px;
          cursor: pointer;
        }
        </style>
        `;
  $("head").append(style);
}

// Initialize when needed
$(document).ready(function () {
  addNotificationStyles();
  if (!$(".notification-modal").length) {
    addNotificationStyles();
  }
});

// SET TRANSCRIPT COLUMN HEADERS FROM THE SCHOOL'S RESULT SETTINGS
function applyTranscriptHeaders(settings, session, term, suffix = "") {
  if (!settings) return;
  [
    "sn",
    "first_test",
    "second_test",
    "note_ass",
    "cbt",
    "project",
    "exam",
    "total",
    "grade",
    "remark",
  ].forEach((key) => {
    const header = document.getElementById(
      `${key}_header_${session}_${term}${suffix}`
    );
    if (header && settings[key] && settings[key].header) {
      header.textContent = String(settings[key].header).toUpperCase();
    }
  });
}

// SHOW/HIDE TRANSCRIPT COMMENTS AND CLASS POSITION FROM SCHOOL SETTINGS
function applyCommentSettings(data, idSuffix) {
  const teacherComment = document.getElementById("teacher_comment_" + idSuffix);
  if (teacherComment) {
    teacherComment.closest("tr").hidden = data.show_teacher_comment === false;
  }

  const principalComment = document.getElementById(
    "principal_comment_" + idSuffix
  );
  if (principalComment) {
    const text = document.createElement("i");
    text.textContent = data.principal_comment || "";
    principalComment.replaceChildren(text);
    principalComment.closest("tr").hidden =
      data.show_principal_comment === false;
  }

  // SIGNATURES
  applySignature("teacher", data.teacher_signature, data.allow_result_signature === true, idSuffix);
  applySignature("principal", data.principal_signature, data.allow_result_signature === true, idSuffix);

  // NEXT RESUMPTION DATE
  const resumptionRow = document.getElementById("next_resumption_row_" + idSuffix);
  if (resumptionRow) {
    resumptionRow.hidden = data.show_next_resumption_date !== true;
    document.getElementById("next_resumption_date_" + idSuffix).textContent =
      formatResumptionDate(data.next_resumption_date) || "-";
  }
}

function applyClassPositionSetting(data, idSuffix) {
  const classPosition = document.getElementById("class_position_" + idSuffix);
  if (classPosition) {
    classPosition.parentElement.hidden = data.show_class_position === false;
  }

  // POSITION, CLASS HIGHEST, CLASS LOWEST AND CLASS AVERAGE COLUMNS
  ["class_average", "class_lowest", "class_highest", "position"].forEach(
    (key) => {
      const header = document.getElementById(key + "_header_" + idSuffix);
      if (header) {
        header.hidden = data.show_class_position === false;
      }
    }
  );
}

// SAVE HEAD/PRINCIPAL COMMENT (ONE TIMER PER COMMENT BOX)
const principalCommentTimers = {};
function uploadPrincipalCommentDebouncer(element, session, term, studentId) {
  clearTimeout(principalCommentTimers[element.id]);
  principalCommentTimers[element.id] = setTimeout(() => {
    uploadPrincipalComment(
      element.innerText.trim(),
      session,
      term,
      studentId,
      element.id.replace("principal_comment_", "")
    );
  }, 2000);
}

function uploadPrincipalComment(value, session, term, studentId, idSuffix) {
  document.getElementById("result_upload_style").innerHTML = `
    [contenteditable] {
      outline-color: #fc8c03;
    }`;

  fetch(ip + "/api/admin/upload-principal-comment", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      student_id: studentId,
      session: session,
      term: term,
      value: value,
    }),
  })
    .then(function (res) {
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      if (data.success) {
        document.getElementById("result_upload_style").innerHTML = `
          [contenteditable] {
            outline-color: #105c05;
          }`;

        // SHOW THE SIGNATURE SAVED WITH THE COMMENT
        const box = document.getElementById("principal_signature_box_" + idSuffix);
        if (box && data.principal_signature) {
          applySignature("principal", data.principal_signature, !box.hidden, idSuffix);
        }
      } else if (data.message) {
        document.getElementById("result_upload_style").innerHTML = `
          [contenteditable] {
            outline-color: #dc3545;
          }`;
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

// STAFF SIGNATURE (EDIT STAFF PAGE)
function showSignaturePreview(src) {
  const img = document.getElementById("signaturePreview");
  const empty = document.getElementById("signatureEmpty");
  if (!img || !empty) return;
  if (src) {
    img.src = src;
  } else {
    img.removeAttribute("src");
  }
  img.hidden = !src;
  empty.hidden = !!src;
}

function previewSignature(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => showSignaturePreview(e.target.result);
  reader.readAsDataURL(file);
}

function loadStaffSignature(teacherId) {
  fetch(ip + "/api/admin/staff-signature/" + encodeURIComponent(teacherId), {
    method: "GET",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      Authorization: "Bearer " + localStorage["token"],
    },
  })
    .then((res) => res.json())
    .then((data) => {
      const valid =
        typeof data.signature === "string" &&
        data.signature.startsWith("data:image/");
      showSignaturePreview(valid ? data.signature : null);
    })
    .catch((err) => console.log(err));
}

function uploadSignature() {
  const input = document.getElementById("signatureUpload");
  if (!input.files || input.files.length < 1) {
    return warningtoast("<b>Please select a signature image.</b>");
  }

  const formData = new FormData();
  formData.append("file", input.files[0]);
  formData.append("teacher_id", JSON.parse(localStorage["editTeacher"]).id);

  warningtoast("<b>Uploading ... Please wait</b>");
  fetch(ip + "/api/admin/upload-signature", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      Authorization: "Bearer " + localStorage["token"],
    },
    body: formData,
  })
    .then(function (res) {
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        showSignaturePreview(data.signature);
        input.value = "";
      } else {
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => console.log(err));
}

function setPrincipal(checkbox) {
  const editTeacher = JSON.parse(localStorage["editTeacher"]);

  warningtoast("<b>Processing ... Please wait</b>");
  fetch(ip + "/api/admin/set-principal", {
    method: "POST",
    headers: {
      Accept: "application/json",
      school: localStorage["school"],
      "Content-type": "application/json",
      Authorization: "Bearer " + localStorage["token"],
    },
    body: JSON.stringify({
      teacher_id: editTeacher.id,
      is_principal: checkbox.checked ? "YES" : "NO",
    }),
  })
    .then(function (res) {
      if (res.status == 401) {
        openAuthenticationModal();
      }
      return res.json();
    })
    .then((data) => {
      toastr.remove();
      if (data.success) {
        successtoast("<b>" + data.message + "</b>");
        editTeacher.is_principal = checkbox.checked ? 1 : 0;
        localStorage.setItem("editTeacher", JSON.stringify(editTeacher));
        if (parent.getAllTeacherForTable) parent.getAllTeacherForTable();
      } else {
        checkbox.checked = !checkbox.checked;
        errortoast("<b>" + data.message + "</b>");
      }
    })
    .catch((err) => {
      checkbox.checked = !checkbox.checked;
      console.log(err);
    });
}

// SHOW A SIGNATURE (data:image URI) NEXT TO A RESULT COMMENT
function applySignature(kind, signature, allowed, idSuffix) {
  const box = document.getElementById(kind + "_signature_box_" + idSuffix);
  const img = document.getElementById(kind + "_signature_" + idSuffix);
  const blank = document.getElementById(kind + "_signature_blank_" + idSuffix);
  if (!box || !img || !blank) return;

  box.hidden = !allowed;
  const valid = typeof signature === "string" && signature.startsWith("data:image/");
  if (valid) {
    img.src = signature;
  } else {
    img.removeAttribute("src");
  }
  img.hidden = !valid;
  blank.hidden = valid;
}

// "2026-09-14" -> "14 September, 2026"
function formatResumptionDate(value) {
  if (!value) return "";
  const parts = String(value).substring(0, 10).split("-");
  if (parts.length !== 3) return String(value);
  const months = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
  const month = months[Number(parts[1]) - 1];
  return month ? `${Number(parts[2])} ${month}, ${parts[0]}` : String(value);
}
