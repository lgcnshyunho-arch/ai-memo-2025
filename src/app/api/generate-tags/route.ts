import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'

export async function POST(request: NextRequest) {
  try {
    const { title, content } = await request.json()

    if (!content || typeof content !== 'string') {
      return NextResponse.json(
        { error: '메모 내용이 필요합니다.' },
        { status: 400 }
      )
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Gemini API 키가 설정되지 않았습니다.' },
        { status: 500 }
      )
    }

    const ai = new GoogleGenAI({ apiKey })

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash-001',
      contents: `다음 메모에 적합한 태그 3-5개를 생성해주세요.

규칙:
1. 한국어 단어로만 생성 (영어 사용 금지)
2. 메모의 핵심 주제나 키워드를 태그로 선택
3. 간결하고 명확한 단어 사용 (2-4글자)
4. 쉼표로 구분된 태그만 출력 (다른 설명 금지)
5. 예시: 업무, 회의, 기획, 마케팅, 개발

메모 제목: ${title || '제목 없음'}
메모 내용:
${content}

태그 (쉼표로 구분):`,
      config: {
        maxOutputTokens: 100,
        temperature: 0.2,
        topP: 0.7,
        topK: 20,
      },
    })

    const tagsText = response.text?.trim() || ''
    
    // 태그를 쉼표로 분리하고 정리
    const tags = tagsText
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0 && tag.length <= 10)
      .slice(0, 5) // 최대 5개로 제한

    if (tags.length === 0) {
      return NextResponse.json(
        { error: '태그 생성에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ tags })
  } catch (error) {
    console.error('태그 생성 API 에러:', error)
    
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        return NextResponse.json(
          { error: 'API 키가 유효하지 않습니다.' },
          { status: 401 }
        )
      }
      
      if (error.message.includes('model')) {
        return NextResponse.json(
          { error: '모델에 접근할 수 없습니다.' },
          { status: 503 }
        )
      }
    }

    return NextResponse.json(
      { error: '태그 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

