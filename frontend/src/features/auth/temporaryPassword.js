// Тимчасовий пароль, з яким щойно увійшли: щоб не просити вводити його вдруге на сторінці заміни.
// Живе лише в пам'яті вкладки (не в redux і не в localStorage) і прив'язаний до конкретного користувача.
let saved = null

export const rememberTemporaryPassword = (userId, password) => {
  saved = { userId, password }
}

export const forgetTemporaryPassword = () => {
  saved = null
}

export const readTemporaryPassword = (userId) => (saved?.userId === userId ? saved.password : null)
