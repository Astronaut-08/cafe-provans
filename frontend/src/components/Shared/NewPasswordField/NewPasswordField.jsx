import PasswordField from '../PasswordField/PasswordField'

export default function NewPasswordField(props) {
  return (
    <PasswordField
      name="new_password"
      label="Новий пароль"
      placeholder="Введіть новий пароль"
      hint="Від 8 до 128 символів."
      maxLength={128}
      autoComplete="new-password"
      {...props}
    />
  )
}
