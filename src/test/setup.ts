import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// 테스트마다 그린 화면을 치운다(전역 모드가 아니라 저절로 치워지지 않는다).
afterEach(() => cleanup())
