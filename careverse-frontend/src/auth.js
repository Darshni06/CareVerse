import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserAttribute,
} from 'amazon-cognito-identity-js'

const poolData = {
  UserPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
  ClientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
}

function getPool() {
  if (!poolData.UserPoolId || !poolData.ClientId) {
    throw new Error(
      'Cognito is not configured — set VITE_COGNITO_USER_POOL_ID and VITE_COGNITO_CLIENT_ID in .env'
    )
  }

  return new CognitoUserPool(poolData)
}

export function signUp(email, password, role) {
  return new Promise((resolve, reject) => {
    const attributes = [
      new CognitoUserAttribute({
        Name: 'email',
        Value: email,
      }),
      new CognitoUserAttribute({
        Name: 'custom:role',
        Value: role,
      }),
    ]

    getPool().signUp(
      email,
      password,
      attributes,
      null,
      (err, result) => {
        if (err) reject(err)
        else resolve(result)
      }
    )
  })
}

export function confirmSignUp(email, code) {
  return new Promise((resolve, reject) => {
    const user = new CognitoUser({
      Username: email,
      Pool: getPool(),
    })

    user.confirmRegistration(code, true, (err, result) => {
      if (err) reject(err)
      else resolve(result)
    })
  })
}

export function signIn(email, password) {
  return new Promise((resolve, reject) => {
    const user = new CognitoUser({
      Username: email,
      Pool: getPool(),
    })

    const authDetails = new AuthenticationDetails({
      Username: email,
      Password: password,
    })

    user.authenticateUser(authDetails, {
      onSuccess: (session) => {
        const accessToken = session.getAccessToken()

        resolve({
          accessToken: accessToken.getJwtToken(),
          role:
            session.getIdToken().payload['custom:role'] || 'patient',
          email: session.getIdToken().payload.email,
        })
      },

      onFailure: (err) => reject(err),
    })
  })
}

export function signOut() {
  const user = getPool().getCurrentUser()

  if (user) {
    user.signOut()
  }
}

export function getCurrentSession() {
  return new Promise((resolve) => {
    const user = getPool().getCurrentUser()

    if (!user) {
      return resolve(null)
    }

    user.getSession((err, session) => {
      if (err || !session || !session.isValid()) {
        return resolve(null)
      }

      const accessToken = session.getAccessToken()

      resolve({
        accessToken: accessToken.getJwtToken(),
        role:
          session.getIdToken().payload['custom:role'] || 'patient',
        email: session.getIdToken().payload.email,
      })
    })
  })
}