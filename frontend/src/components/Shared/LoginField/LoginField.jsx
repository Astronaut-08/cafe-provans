import TextInput from '../TextInput/TextInput'

export default function LoginField() {
  return (
    <TextInput
      name="login"
      label="Логін"
      placeholder="Введіть логін"
      autoComplete="username"
      autoCapitalize="none"
      spellCheck="false"
      maxLength={50}
    />
  )
}
