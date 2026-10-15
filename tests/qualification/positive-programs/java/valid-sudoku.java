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
Set<String> seen=new HashSet<>();List<Object>b=list(d.get("board"));for(int r=0;r<9;r++)for(int c=0;c<9;c++){Object row=b.get(r);String v=row instanceof String?str(row).substring(c,c+1):str(list(row).get(c));if(v.equals("."))continue;if(!seen.add("r"+r+":"+v)||!seen.add("c"+c+":"+v)||!seen.add("b"+(r/3*3+c/3)+":"+v))return false;}return true;
    }
}
