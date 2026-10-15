import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Object> raw=list(d.get("stickers"));int[][] supply=new int[raw.size()][26];for(int i=0;i<raw.size();i++)for(char c:str(raw.get(i)).toCharArray())supply[i][c-'a']++;Map<String,Integer> memo=new HashMap<>();memo.put("",0);class DP{int go(String rem){Integer known=memo.get(rem);if(known!=null)return known;int[] need=new int[26];for(char c:rem.toCharArray())need[c-'a']++;int best=1000000;for(int[] row:supply)if(row[rem.charAt(0)-'a']>0){StringBuilder next=new StringBuilder();for(int c=0;c<26;c++)next.append(String.valueOf((char)('a'+c)).repeat(Math.max(0,need[c]-row[c])));best=Math.min(best,1+go(next.toString()));}memo.put(rem,best);return best;}}char[] chars=str(d.get("target")).toCharArray();Arrays.sort(chars);int answer=new DP().go(new String(chars));return answer>=1000000?-1:answer;
    }
}
