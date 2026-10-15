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
String s=str(d.get("bits"));int k=(int)num(d.get("k"));long count=1L<<k;if(s.length()-k+1<count)return false;Set<Long>seen=new HashSet<>();long mask=0;for(int i=0;i<s.length();i++){mask=((mask<<1)|(s.charAt(i)-'0'))&(count-1);if(i>=k-1)seen.add(mask);}return seen.size()==count;
    }
}
