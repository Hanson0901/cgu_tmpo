
let username = "";
let isSSOLogin = false
let ssoData = null
let currentAccounts = null
let openMSALRedirect = true;

function getIsSSOLogin()
{
    return isSSOLogin
}
function getSSOData()
{
    return ssoData
}
// 2024-08-28 change loginPopup to loginRedirect
const _myMSALObj = new msal.PublicClientApplication(msalConfig);

window.onload = () => {
	handleRedirect();
}

if(detectDevice() == 'pc')  openMSALRedirect = false;

function detectDevice() {
    const userAgent = navigator.userAgent.toLowerCase();

    // 常見的行動裝置關鍵字
    const isMobile = /iphone|ipod|ipad|android|blackberry|bb|playbook|silk|windows phone|opera mini|iemobile|mobile/i.test(userAgent);
	
	const isMacSafari = /macintosh/i.test(userAgent) && /safari/i.test(userAgent) && !/chrome/i.test(userAgent);

    if (isMobile || isMacSafari) {
        return "mobile";
    } else {
        return "pc";
    }
}

function loginSSO() {
	clearStorage();
	if(openMSALRedirect) {
		_myMSALObj.loginRedirect(loginRequest);
	}
	else {
		const myMSALObj = new msal.PublicClientApplication(msalConfig);
		myMSALObj.loginPopup(loginRequest)
		.then(handleResponse)
		.catch(error => {
			console.error(error);
		});
	}
}

function handleRedirect() {
            _myMSALObj.handleRedirectPromise()
                .then(response => {
                    if (response) {
						ssoData = response
						username = response.account.username;
						console.log('login ok: ' + username)

						getLoginInfo()

						setTimeout(() => {
							document.location.reload();
						  }, 1);
                    }
                })
                .catch(error => {
                    console.error('Error handling redirect:', error);
                });
    }

function logoutRe() {
    if(window.location.href.indexOf('i.cgu.edu.tw') > -1) {
        this.el = document.createElement('iframe');
        this.el.src = 'https://catalog.cgu.edu.tw/logoutre';
        this.el.style.display = 'none';
        document.body.appendChild(this.el);
    }
    if(window.location.href.indexOf('catalog.cgu.edu.tw') > -1) {
        this.el = document.createElement('iframe');
        this.el.src = 'https://i.cgu.edu.tw/logoutre';
        this.el.style.display = 'none';
        document.body.appendChild(this.el);
    } 
}

function loginSSO_Redirect() {    
    const myMSALObjR = new msal.PublicClientApplication(msalConfig);

    myMSALObjR.handleRedirectPromise()
        .then(handleResponse)
        .catch((error) => {
            console.error(error);
        });

    myMSALObjR.loginRedirect(loginRequest);
}

function handleResponse(response) {
    if (response !== null) {
        ssoData = response
        username = response.account.username;
        console.log('login ok: ' + username)

        getLoginInfo()

        setTimeout(() => {
            document.location.reload();
          }, 1);
        
        //location.href = '/ssores'
    } else {
        //selectAccount();
    }
}

function logoutSSO() {
    const myMSALObj = new msal.PublicClientApplication(msalConfig);
    const logoutRequest = {
        account: myMSALObj.getAccountByUsername(username),
        postLogoutRedirectUri: msalConfig.auth.redirectUri,
        mainWindowRedirectUri: msalConfig.auth.redirectUri
    };

	clearStorage();

	if(openMSALRedirect) {
		//myMSALObj.logoutRedirect(logoutRequest);    
		const logoutUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/logout?post_logout_redirect_uri=${encodeURIComponent("https://i.cgu.edu.tw")}`;		
		window.location.href = logoutUrl; // 強制跳轉到全域登出
	}
	else
		myMSALObj.logoutPopup(logoutRequest);    
    
}

function clearStorage() {
    localStorage.clear();
    sessionStorage.clear();

    document.cookie.split(";").forEach(cookie => {
        const name = cookie.split("=")[0].trim();
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
    });

}

function getCurrentAccount() {
    return currentAccounts[0]
}

function getLoginInfo() {
    const myMSALObj = new msal.PublicClientApplication(msalConfig);
    currentAccounts = myMSALObj.getAllAccounts();
    //console.log(currentAccounts)
    

    if (currentAccounts.length === 0) {
        return false
    } else if (currentAccounts.length > 1) {
        // Add choose account code here
        console.warn("Multiple accounts detected.");
    } else if (currentAccounts.length === 1) {
        username = currentAccounts[0].username;
        isSSOLogin = true
        //console.log('SSO Login username: ', username)

        const acc = currentAccounts[0]    
        localStorage.setItem('userName',acc.name)
        localStorage.setItem('LoginId',acc.username)
        localStorage.setItem('stid',acc.username.split('@')[0])

        //localStorage.setItem('role','')
        return true
    }
}