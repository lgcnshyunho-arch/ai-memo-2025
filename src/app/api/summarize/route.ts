import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'

export async function POST(request: NextRequest) {
  try {
    const { content } = await request.json()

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
      contents: `다음 메모를 요약해주세요. 요약 규칙:
1. 원문의 핵심 정보만 추출
2. 객관적이고 사실적인 내용만 포함
3. 창의적 해석이나 추가 설명 금지
4. 2-3문장으로 간결하게
5. 불릿 포인트나 목록 형태로 작성

메모 내용:
${content}`,
      config: {
        maxOutputTokens: 200,
        temperature: 0.1,
        topP: 0.7,
        topK: 20,
      },
    })

    const summary = response.text

    if (!summary) {
      return NextResponse.json(
        { error: '요약 생성에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ summary })
  } catch (error) {
    console.error('요약 API 에러:', error)
    
    if (error instanceof Error) {
      // API 키 관련 에러
      if (error.message.includes('API key')) {
        return NextResponse.json(
          { error: 'API 키가 유효하지 않습니다.' },
          { status: 401 }
        )
      }
      
      // 모델 관련 에러
      if (error.message.includes('model')) {
        return NextResponse.json(
          { error: '모델에 접근할 수 없습니다.' },
          { status: 503 }
        )
      }
    }

    return NextResponse.json(
      { error: '요약 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
