import { useState } from 'react'
import PasswordVisibility from '../PasswordVisibility/PasswordVisibility'
import TextInput from '../TextInput/TextInput'

export default function PasswordField(props) {
  const [isVisible, setVisible] = useState(false)

  return (
    <TextInput
      {...props}
      type={isVisible ? 'text' : 'password'}
      trailing={<PasswordVisibility isVisible={isVisible} onToggle={() => setVisible(!isVisible)} />}
    />
  )
}
