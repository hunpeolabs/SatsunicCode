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
String s=str(d.get("text")),p=str(d.get("pattern"));if(p.isEmpty())return "";Map<Character,Integer>need=new HashMap<>();for(char c:p.toCharArray())need.put(c,need.getOrDefault(c,0)+1);int missing=p.length(),l=0,start=0,len=Integer.MAX_VALUE;for(int r=0;r<s.length();r++){char c=s.charAt(r);int n=need.getOrDefault(c,0);if(n>0)missing--;need.put(c,n-1);while(missing==0){if(r-l+1<len){len=r-l+1;start=l;}char x=s.charAt(l++);int v=need.getOrDefault(x,0)+1;need.put(x,v);if(v>0)missing++;}}return len==Integer.MAX_VALUE?"":s.substring(start,start+len);
    }
}
